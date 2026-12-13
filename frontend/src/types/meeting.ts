export type MeetingStatus = "scheduled" | "live" | "ended";

export interface User {
  id: number;
  name: string;
  avatar_url?: string | null;
  created_at: string;
}

export interface Participant {
  id: number;
  meeting_id: number;
  user_id?: number | null;
  display_name: string;
  role: "host" | "guest" | string;
  status?: "waiting" | "admitted" | string;
  is_muted?: boolean;
  joined_at: string;
  left_at?: string | null;
  host_token?: string | null;
}

export interface Meeting {
  id: number;
  meeting_code: string;
  title: string;
  description?: string | null;
  meeting_type: "instant" | "scheduled";
  invite_link?: string;
  host_id: number;
  scheduled_at?: string | null;
  duration_minutes: number;
  status: MeetingStatus;
  created_at: string;
  started_at?: string | null;
  ended_at?: string | null;
  host?: User | null;
  participants: Participant[];
  host_token?: string | null;
}

export interface Recording {
  id: number;
  meeting_id: number;
  filename: string;
  file_url: string;
  size_bytes: number;
  created_at: string;
}
