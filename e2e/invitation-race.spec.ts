import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline";
import { expect, test } from "@playwright/test";

test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires the local Supabase database.");

const container = "supabase_db_todo-max";
const args = ["exec", "-i", container, "psql", "-X", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-qAt"];

function query(sql: string) {
  return execFileSync("docker", [...args, "-c", sql], { encoding: "utf8" }).trim();
}

function session() {
  const child = spawn("docker", args);
  const lines = createInterface({ input: child.stdout });
  let errors = "";
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => { errors += chunk; });
  async function next() {
    const result = await lines[Symbol.asyncIterator]().next();
    if (result.done) throw new Error(`Database session ended: ${errors}`);
    return result.value;
  }
  return { child, next };
}

async function close(child: ChildProcessWithoutNullStreams) {
  if (child.exitCode !== null) return;
  child.stdin.end("\\q\n");
  await new Promise<void>((resolve) => child.once("close", () => resolve()));
}

test("serializes accepting an invitation against token rejection", async () => {
  test.setTimeout(30_000);
  const owner = randomUUID();
  const recipient = randomUUID();
  const todo = randomUUID();
  const invite = randomUUID();
  const token = randomUUID();
  const email = `${recipient}@example.test`;
  let rejecting: ReturnType<typeof session> | undefined;
  let accepting: ReturnType<typeof session> | undefined;
  try {
    query(`
      begin;
      insert into auth.users (id, email, email_confirmed_at) values
        ('${owner}', '${owner}@example.test', now()), ('${recipient}', '${email}', now());
      insert into public.todos (id, owner_id, title) values ('${todo}', '${owner}', 'Race test');
      select set_config('request.jwt.claims', '{"sub":"${owner}","role":"authenticated"}', true);
      insert into public.todo_invites (id, todo_id, invited_email, token_hash)
        values ('${invite}', '${todo}', '${email}', encode(sha256(convert_to('${token}', 'UTF8')), 'hex'));
      commit;
    `);
    rejecting = session();
    rejecting.child.stdin.write(`
      begin;
      select set_config('request.jwt.claims', '{"sub":"${recipient}","role":"authenticated"}', true);
      select public.reject_share('${token}');
      select 'ready';
    `);
    expect(await rejecting.next()).toContain(recipient);
    expect(await rejecting.next()).toBe("t");
    expect(await rejecting.next()).toBe("ready");

    accepting = session();
    accepting.child.stdin.write(`
      select pg_backend_pid();
      begin;
      select set_config('request.jwt.claims', '{"sub":"${recipient}","role":"authenticated"}', true);
      select coalesce(public.accept_todo_invite('${invite}')::text, 'not accepted');
      commit;
    `);
    const pid = Number(await accepting.next());
    expect(Number.isInteger(pid) && pid > 0).toBe(true);
    expect(await accepting.next()).toContain(recipient);
    let waiting = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (query(`select wait_event_type from pg_stat_activity where pid = ${pid}`) === "Lock") {
        waiting = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    expect(waiting).toBe(true);
    rejecting.child.stdin.write("commit;\n");
    expect(await accepting.next()).toBe("not accepted");
    expect(query(`select (accepted_at is null and declined_at is not null)::text from public.todo_invites where id = '${invite}'`)).toBe("true");
    expect(query(`select count(*) from public.todo_members where todo_id = '${todo}' and user_id = '${recipient}' and ended_at is null`)).toBe("0");
  } finally {
    if (rejecting) await close(rejecting.child);
    if (accepting) await close(accepting.child);
    query(`delete from auth.users where id in ('${owner}', '${recipient}')`);
  }
});
