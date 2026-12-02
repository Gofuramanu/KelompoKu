export type TaskStatus = "TODO" | "IN_PROGRESS" | "REVIEW_OR_BLOCKED" | "DONE";

export type MemberRole = "LEADER" | "MEMBER";

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  nim: string | null;
  avatarColor: string;
  initials: string;
}

export interface ProjectMemberDTO {
  id: string;
  projectId: string;
  userId: string;
  role: MemberRole;
  joinedAt: string;
  user: UserDTO;
  taskCount: number;
  statusBreakdown: Record<TaskStatus, number>;
}

export interface SubTaskDTO {
  id: string;
  projectId: string;
  title: string;
  status: TaskStatus;
  hasBlocker: boolean;
  blockerNote: string | null;
  docUrl: string | null;
  dueDate: string;
  assigneeId: string | null;
  assignee: UserDTO | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogDTO {
  id: string;
  projectId: string;
  actorId: string | null;
  actor: UserDTO | null;
  actionType: string;
  message: string;
  createdAt: string;
}

export interface ProjectSummaryDTO {
  id: string;
  title: string;
  subtitle: string;
  courseCode: string | null;
  joinCode: string;
  bannerColor: string;
  bannerImage: string | null;
  mainDeadline: string;
  archived: boolean;
  leader: UserDTO | null;
  myRole: MemberRole;
  memberCount: number;
  totalTasks: number;
  completedTasks: number;
  unassignedCount: number;
  blockerCount: number;
  nearestDeadline: string | null;
}

export interface UrgentTaskItemDTO {
  id: string;
  title: string;
  status: TaskStatus;
  hasBlocker: boolean;
  blockerNote: string | null;
  dueDate: string;
  projectId: string;
  projectTitle: string;
  assignee: UserDTO | null;
}

export interface ProjectDetailDTO {
  id: string;
  title: string;
  subtitle: string;
  courseCode: string | null;
  joinCode: string;
  bannerColor: string;
  bannerImage: string | null;
  mainDeadline: string;
  archived: boolean;
  myRole: MemberRole;
  members: ProjectMemberDTO[];
  subTasks: SubTaskDTO[];
  activities: ActivityLogDTO[];
}
