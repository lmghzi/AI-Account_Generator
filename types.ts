export interface PasswordOptions {
  length: number;
  includeNumbers: boolean;
  includeSymbols: boolean;
}

export interface UserInfo {
  firstName: string;
  lastName: string;
  interests: string;
}

export interface GeneratedCredentials {
  usernames: string[];
  password: string;
}

export interface WalletEntry {
  id: string;
  userInfo: UserInfo;
  credentials: GeneratedCredentials;
}
