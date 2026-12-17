import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "../_components/footer";

export const metadata: Metadata = { title: "Privacy · todo-max" };

const CONTACT = "todomax.app@gmail.com";

const sections: { title: string; items: string[] }[] = [
  {
    title: "What todo-max stores",
    items: [
      "From your Google account when you sign in: your name, email address and the address of your profile photo.",
      "What you write: todo titles, descriptions, comments, due dates, and each note's color and paper.",
      "What happens on a todo: its status, who is on it, who it is assigned to, its subtasks, what you have pinned, and notifications for you.",
      "What you attach to a todo: the name and the web address. todo-max does not copy, open or store the file itself.",
      "Invitations you create, including the email address you invite. Invite links are stored only as a one-way hash.",
      "When you send an invitation email, a record that you sent one, so we can limit how many are sent per day.",
    ],
  },
  {
    title: "What other people can see",
    items: [
      "A todo is private to you until you invite someone or give them a link.",
      "Everyone who joins a todo can see its title, description and due date, and the names and profile photos of everyone on it. They cannot see your email address or who else you have invited.",
      "Everyone on a todo can see its activity: who created it, joined, left, was removed, started or finished it, and when. It keeps earlier titles and descriptions, including text that was since deleted. This includes people who join later, who will also see the names of people who left before them.",
      "Everyone on a todo can see its comments, including people who join later. You can edit or delete your own comments, and the todo's owner can delete any of them. When a comment is edited, what it said before stays visible in the activity until the comment is deleted.",
      "A todo can have subtasks. Everyone on a todo is also on everything under it, including subtasks added later, and can see who each of them is assigned to.",
      "Someone invited only to a subtask sees that subtask, its people, comments and activity, and everything under it, including what is added later. They are not shown the todos above it or beside it, or that there are any.",
      "Activity shows that an invitation was sent or declined, but only the todo's owner sees the address it was sent to.",
      "Anyone who opens an active invite link can see the todo's title and the owner's name before signing in, and its description and due date after signing in.",
      "An invitation email contains your name, the todo's title and the invite link. Emails about a todo, which only go to people on it, contain its title, description, due date, subtasks and, for comments, the new comments. They stay in the recipient's inbox even if the todo is later changed or deleted.",
    ],
  },
  {
    title: "How long it is kept",
    items: [
      "A todo and its activity are kept until its owner deletes it. Removing someone from a todo, or leaving it, does not erase what they wrote, including their comments. Deleting a comment removes its text, including earlier versions.",
      "Notifications keep the todo's title and the name of the person who acted, as they were at the time, even after the todo is renamed or deleted.",
      "Addresses you have invited are remembered so they can be suggested to you next time, including after the todo is deleted. You can remove any of them from the suggestions.",
    ],
  },
  {
    title: "Google",
    items: [
      "Sign-in is handled with Google.",
      "Profile photos are loaded by your browser directly from Google, which means Google receives the usual information a web request carries, such as your IP address.",
      "Searching your Google contacts is optional and asks for your permission first. Your browser asks Google directly. Your contacts and the access token are not sent to or stored by todo-max; only an address you choose to invite is.",
      "Attaching a file from Google Drive is optional and asks for your permission first. Google's file picker runs in your browser and gives todo-max access only to the files you pick. Only their names and links are stored; the access token is not sent to or stored by todo-max.",
      "todo-max's use of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements. It is not sold, used for advertising, or used to train models.",
    ],
  },
  {
    title: "Credits",
    items: [
      "The hand-drawn emoji are from OpenMoji (openmoji.org), the open-source emoji and icon project, used under the CC BY-SA 4.0 license.",
    ],
  },
  {
    title: "Cookies and your device",
    items: [
      "A cookie keeps you signed in, and a short-lived one remembers which link to return you to after signing in.",
      "If you pick light or dark mode, that choice is saved in your browser.",
      "There are no advertising or analytics trackers.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 pt-10 pb-2">
      <Link
        href="/"
        className="flex min-h-11 items-center self-start font-hand text-3xl font-bold"
      >
        todo-max
      </Link>
      <article className="flex flex-col gap-6 rounded-2xl bg-surface p-6 text-sm leading-6 sm:p-8">
        <h1 className="font-hand text-3xl">Privacy</h1>
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="mb-2 text-base font-semibold">{s.title}</h2>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              {s.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
        <section>
          <h2 className="mb-2 text-base font-semibold">
            Questions or deleting your data
          </h2>
          <p>
            To ask a question, or to have your account and data deleted, write
            to {CONTACT}.
          </p>
        </section>
      </article>
      <Footer />
    </main>
  );
}
