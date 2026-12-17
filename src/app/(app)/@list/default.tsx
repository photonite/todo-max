import { BoardList } from "../board-list";

// Under an open todo after a full page load the board is not known from the address, so the default one shows.
export default function Fallback() {
  return <BoardList board={null} />;
}
