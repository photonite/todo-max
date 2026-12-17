import { BoardList } from "../../../board-list";

// One of the person's own boards. An id that is not one of them goes to the default board.
export default async function Board({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BoardList board={id} />;
}
