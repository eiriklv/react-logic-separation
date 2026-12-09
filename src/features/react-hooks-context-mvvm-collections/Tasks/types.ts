export interface Task {
  id: string;
  text: string;
  ownerId: string;
  completed?: boolean;
}

export interface User {
  id: string;
  name: string;
  profileImageUrl: string;
}
