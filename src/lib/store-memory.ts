// In-memory storage for demo purposes

interface Admin {
  id: string;
  email: string;
  password: string;
  name: string;
  role: string;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface AuditLog {
  id: string;
  adminId: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

interface GameStatsHistory {
  id: string;
  universeId: string;
  activePlayers: number;
  totalFavorites: number;
  totalVotes: number;
  totalDownvotes: number;
  visits: number;
  recordedAt: Date;
  createdAt: Date;
}

interface Setting {
  key: string;
  value: string;
}

// In-memory stores
const admins: Map<string, Admin> = new Map();
const auditLogs: AuditLog[] = [];
const gameStatsHistory: GameStatsHistory[] = [];
const settings: Map<string, Setting> = new Map();

// Generate unique ID
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Admin operations
export const adminDb = {
  create: async (data: Omit<Admin, 'id' | 'createdAt' | 'updatedAt'>): Promise<Admin> => {
    const admin: Admin = {
      ...data,
      id: generateId(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    admins.set(admin.id, admin);
    return admin;
  },

  findUnique: async (where: { id?: string; email?: string }): Promise<Admin | null> => {
    if (where.id) {
      return admins.get(where.id) || null;
    }
    if (where.email) {
      for (const admin of admins.values()) {
        if (admin.email === where.email) {
          return admin;
        }
      }
    }
    return null;
  },

  update: async (where: { id: string }, data: Partial<Admin>): Promise<Admin | null> => {
    const admin = admins.get(where.id);
    if (!admin) return null;
    const updated = { ...admin, ...data, updatedAt: new Date() };
    admins.set(where.id, updated);
    return updated;
  },
};

// Audit log operations
export const auditLogDb = {
  create: async (data: Omit<AuditLog, 'id' | 'createdAt'>): Promise<AuditLog> => {
    const log: AuditLog = {
      ...data,
      id: generateId(),
      createdAt: new Date(),
    };
    auditLogs.unshift(log); // Add to beginning for newest first
    return log;
  },

  findMany: async (options?: {
    where?: { action?: string; resource?: string };
    orderBy?: { createdAt: 'desc' | 'asc' };
    skip?: number;
    take?: number;
  }): Promise<AuditLog[]> => {
    let result = [...auditLogs];

    if (options?.where) {
      if (options.where.action) {
        result = result.filter((l) => l.action === options.where!.action);
      }
      if (options.where.resource) {
        result = result.filter((l) => l.resource === options.where!.resource);
      }
    }

    if (options?.orderBy?.createdAt === 'desc') {
      result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }

    const skip = options?.skip || 0;
    const take = options?.take || result.length;

    return result.slice(skip, skip + take);
  },

  count: async (options?: { where?: { action?: string; resource?: string } }): Promise<number> => {
    if (!options?.where) return auditLogs.length;

    return auditLogs.filter((l) => {
      if (options.where!.action && l.action !== options.where!.action) return false;
      if (options.where!.resource && l.resource !== options.where!.resource) return false;
      return true;
    }).length;
  },
};

// Game stats history operations
export const gameStatsDb = {
  create: async (data: Omit<GameStatsHistory, 'id' | 'createdAt'>): Promise<GameStatsHistory> => {
    const stats: GameStatsHistory = {
      ...data,
      id: generateId(),
      createdAt: new Date(),
    };
    gameStatsHistory.unshift(stats);
    return stats;
  },

  findMany: async (options?: {
    where?: { universeId?: string; recordedAt?: { gte?: Date } };
    orderBy?: { recordedAt: 'desc' | 'asc' };
    take?: number;
  }): Promise<GameStatsHistory[]> => {
    let result = [...gameStatsHistory];

    if (options?.where?.universeId) {
      result = result.filter((s) => s.universeId === options.where!.universeId);
    }
    if (options?.where?.recordedAt?.gte) {
      result = result.filter((s) => s.recordedAt >= options.where!.recordedAt!.gte!);
    }

    if (options?.orderBy?.recordedAt === 'desc') {
      result.sort((a, b) => b.recordedAt.getTime() - a.recordedAt.getTime());
    }

    if (options?.take) {
      result = result.slice(0, options.take);
    }

    return result;
  },

  findFirst: async (options?: {
    where?: { universeId?: string; recordedAt?: { gte?: Date } };
  }): Promise<GameStatsHistory | null> => {
    const results = await gameStatsDb.findMany(options);
    return results[0] || null;
  },
};

// Settings operations
export const settingsDb = {
  upsert: async (options: {
    where: { key: string };
    update: { value: string };
    create: { key: string; value: string };
  }): Promise<Setting> => {
    const setting: Setting = {
      key: options.where.key,
      value: options.update.value,
    };
    settings.set(setting.key, setting);
    return setting;
  },

  findMany: async (): Promise<Setting[]> => {
    return Array.from(settings.values());
  },
};

// Export a unified db object for compatibility
export const db = {
  admin: adminDb,
  auditLog: auditLogDb,
  gameStatsHistory: gameStatsDb,
  setting: settingsDb,
};
