export type Role = "tutor" | "user";

export interface Message {
  id: string;
  role: Role;
  text: string;
}

// Contrato que todo tutor precisa seguir (simulado ou IA real).
// Trocar o MockTutor por um ClaudeTutor depois não exige mexer na tela.
export interface TutorProvider {
  reply(history: Message[]): AsyncGenerator<string>;
}
