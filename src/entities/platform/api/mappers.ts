import { type User } from "@/entities/user/@x/platform";
import { type Team } from "@/entities/team/@x/platform";
import { type Tournament } from "@/entities/tournament/@x/platform";
import { type TeamInvitation, type InvitationStatus } from "@/entities/team-invitation/@x/platform";
import { type AppNotification } from "@/entities/notification/@x/platform";
import {
  type TournamentApplication,
  type Status,
} from "@/entities/tournament-application/@x/platform";
import { type AdminLog } from "@/entities/admin-log/@x/platform";
import { type Feedback } from "@/entities/feedback/@x/platform";

export interface UserDto {
  id: string;
  email: string;
  role: "USER" | "ADMIN";
  status?: string;
  firstName: string;
  lastName: string;
  phone?: string;
  telegram?: string;
  birthDate?: string | null;
  bio?: string;
  avatar?: string;
  createdAt?: string;
}

export interface TeamMemberDto {
  userId: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  captain: boolean;
}

export interface TeamDto {
  id: string;
  name: string;
  discipline: string;
  captainId: string;
  members?: TeamMemberDto[];
  createdAt?: string;
  updatedAt?: string;
}

export interface TournamentDto {
  id: string;
  publicNumber: string;
  name: string;
  discipline: string;
  format?: string;
  city: string;
  venue?: string;
  shortDescription: string;
  description?: string;
  startAt: string;
  endAt: string;
  registrationEndsAt?: string | null;
  imageUrl?: string;
  rules?: string[];
  teamSize?: number;
  maxTeams?: number;
  status?: string;
}

export interface InvitationDto {
  id: string;
  teamId: string;
  senderId: string;
  recipientId: string;
  status: InvitationStatus;
  createdAt: string;
  respondedAt?: string | null;
}

export interface NotificationDto {
  id: string;
  userId: string;
  type: AppNotification["type"];
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  invitationId?: string;
}

export interface ApplicationDto {
  id: string;
  teamId: string;
  tournamentId: string;
  captainName: string;
  additionalInfo?: string;
  status: Status;
  createdAt: string;
}

export interface FeedbackDto {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: Feedback["status"];
  createdAt: string;
  updatedAt: string;
  viewedAt?: string | null;
}

export interface LogDto {
  id: string;
  date: string;
  admin: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: unknown;
}

export function mapUser(dto: UserDto): User {
  return {
    id: dto.id,
    email: dto.email,
    role: dto.role,
    firstName: dto.firstName,
    lastName: dto.lastName,
    phone: dto.phone ?? "",
    telegram: dto.telegram ?? "",
    birthDate: dto.birthDate ?? "",
    bio: dto.bio ?? "",
    avatar: dto.avatar ?? "",
    createdAt: dto.createdAt,
  };
}

export function mapTeam(dto: TeamDto): Team {
  return {
    id: dto.id,
    name: dto.name,
    discipline: dto.discipline,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    members: (dto.members ?? []).map((member) => ({
      id: member.userId,
      name: `${member.firstName} ${member.lastName}`.trim(),
      captain: member.captain,
    })),
  };
}

export function mapTournament(dto: TournamentDto): Tournament {
  return {
    id: dto.id,
    publicNumber: dto.publicNumber,
    name: dto.name,
    discipline: dto.discipline,
    format: dto.format ?? "",
    city: dto.city,
    venue: dto.venue ?? "",
    shortDescription: dto.shortDescription,
    description: dto.description ?? "",
    startAt: dto.startAt,
    endAt: dto.endAt,
    registrationEndsAt: dto.registrationEndsAt ?? "",
    rules: dto.rules ?? [],
    imageUrl: dto.imageUrl ?? "",
    teamSize: dto.teamSize,
    maxTeams: dto.maxTeams,
    status: dto.status as Tournament["status"],
  };
}

export function mapInvitation(dto: InvitationDto): TeamInvitation {
  return {
    id: dto.id,
    teamId: dto.teamId,
    senderId: dto.senderId,
    recipientId: dto.recipientId,
    status: dto.status as InvitationStatus,
    createdAt: dto.createdAt,
    respondedAt: dto.respondedAt ?? undefined,
  };
}

export function mapNotification(dto: NotificationDto): AppNotification {
  return {
    id: dto.id,
    userId: dto.userId,
    type: dto.type,
    title: dto.title,
    message: dto.message,
    createdAt: dto.createdAt,
    read: dto.read,
    invitationId: dto.invitationId,
  };
}

export function mapApplication(dto: ApplicationDto): TournamentApplication {
  return {
    id: dto.id,
    teamId: dto.teamId,
    tournamentId: dto.tournamentId,
    captainName: dto.captainName,
    additionalInfo: dto.additionalInfo ?? "",
    status: dto.status as Status,
    createdAt: dto.createdAt,
  };
}

export function mapFeedback(dto: FeedbackDto): Feedback {
  return {
    id: dto.id,
    name: dto.name,
    email: dto.email,
    topic: dto.topic,
    message: dto.message,
    status: dto.status as Feedback["status"],
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    viewedAt: dto.viewedAt ?? undefined,
  };
}

export function mapLog(dto: LogDto): AdminLog {
  let details = "";
  if (typeof dto.details === "string") details = dto.details;
  else if (dto.details && typeof dto.details === "object") details = JSON.stringify(dto.details);
  return {
    id: dto.id,
    date: dto.date,
    admin: dto.admin,
    action: dto.action,
    entityType: dto.entityType,
    entityId: dto.entityId,
    details,
  };
}
