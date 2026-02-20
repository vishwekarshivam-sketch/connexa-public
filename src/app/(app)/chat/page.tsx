import { redirect } from 'next/navigation'

// Redirect /chat to /matches since chats live there
export default function ChatIndexPage() {
  redirect('/matches')
}
