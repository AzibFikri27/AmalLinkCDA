export interface AmalMessage {
  role: 'user' | 'assistant';
  content: string;
  id: string;
}

export interface AmalChatRequest {
  message: string;
  history: Pick<AmalMessage, 'role' | 'content'>[];
}

export interface AmalChatResponse {
  reply: string;
}

export interface AmalChatError {
  ok: false;
  error: string;
}
