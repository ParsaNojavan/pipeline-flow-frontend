export enum Role {
  SUPER = 'SUPER',
  ADMIN = 'ADMIN',
}

export enum ValveState {
  OPEN = 'OPEN',
  CLOSE = 'CLOSE',
}

export enum CommandStatus {
  PENDING = 'PENDING',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  FAILED = 'FAILED',
}

export enum TelemetryRangePreset {
  LAST_1H = '1h',
  LAST_6H = '6h',
  LAST_24H = '24h',
  LAST_7D = '7d',
  LAST_30D = '30d',
  CUSTOM = 'custom',
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  isActive: boolean;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  device?: {
    id: string;
    name: string;
    macAddress: string;
    isOnline: boolean;
    currentValveState: ValveState;
  } | null;
}

export interface Device {
  id: string;
  name: string;
  macAddress: string;
  isOnline: boolean;
  currentValveState: ValveState;
  ownerId?: string | null;
  owner?: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface TelemetryPoint {
  bucket: string;
  avgFlowRate: number;
  maxFlowRate?: number;
  minFlowRate?: number;
  avgSignalStrength: number;
}

export interface TelemetrySummary {
  deviceId: string;
  preset: TelemetryRangePreset;
  from: string;
  to: string;
  totalPoints: number;
  metrics: {
    avgFlowRate: number;
    maxFlowRate: number;
    minFlowRate: number;
    avgSignalStrength: number;
    estimatedTotalVolumeLiters: number;
  };
}
