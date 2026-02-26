import {
  addMinutes,
  endOfDay,
  format,
  getDay,
  parseISO,
  startOfDay,
} from "date-fns";
import { zonedTimeToUtc } from "date-fns-tz";
import { prisma } from "./prisma";

export interface TimeSlot {
  start: string; // ISO
  end: string; // ISO
  available: boolean;
}

export interface AvailableSlot {
  start: string;
  end: string;
  userId?: string;
  userName?: string;
}

const SLOT_DURATION = 30; // minutes
const BUFFER_TIME = 10; // minutes between bookings

export async function getAvailableSlotsForOrg(
  organizationId: string,
  date: string, // YYYY-MM-DD
  timezone: string = "UTC",
): Promise<AvailableSlot[]> {
  const salesUsers = await prisma.user.findMany({
    where: { organizationId, role: "SALES" },
    include: {
      availability: true,
      blockedSlots: {
        where: {
          startTime: { lte: endOfDay(parseISO(date)) },
          endTime: { gte: startOfDay(parseISO(date)) },
        },
      },
      bookings: {
        where: {
          startTime: { lte: endOfDay(parseISO(date)) },
          endTime: { gte: startOfDay(parseISO(date)) },
          status: { not: "CANCELLED" },
        },
      },
    },
  });

  const allSlots = new Map<string, AvailableSlot>();

  for (const user of salesUsers) {
    const userSlots = getUserSlotsForDate(user, date, timezone);
    for (const slot of userSlots) {
      const key = slot.start;
      if (!allSlots.has(key)) {
        allSlots.set(key, { ...slot, userId: user.id, userName: user.name });
      }
    }
  }

  return Array.from(allSlots.values()).sort(
    (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
  );
}

function getUserSlotsForDate(
  user: any,
  date: string,
  timezone: string,
): AvailableSlot[] {
  const dateObj = parseISO(date);
  const dayOfWeek = getDay(dateObj); // 0=Sunday

  const availability = user.availability.find(
    (a: any) => a.dayOfWeek === dayOfWeek && a.isActive,
  );
  if (!availability) return [];

  const startStr = `${date}T${availability.startTime}:00`;
  const endStr = `${date}T${availability.endTime}:00`;

  // Convert availability times to UTC
  const availStart = zonedTimeToUtc(
    startStr,
    availability.timezone || timezone || "UTC",
  );
  const availEnd = zonedTimeToUtc(
    endStr,
    availability.timezone || timezone || "UTC",
  );

  const slots: AvailableSlot[] = [];
  let current = availStart;

  while (addMinutes(current, SLOT_DURATION) <= availEnd) {
    const slotEnd = addMinutes(current, SLOT_DURATION);

    const isBooked = user.bookings.some((b: any) => {
      const bStart = new Date(b.startTime);
      const bEnd = addMinutes(new Date(b.endTime), BUFFER_TIME);
      return current < bEnd && slotEnd > bStart;
    });

    const isBlocked = user.blockedSlots.some((b: any) => {
      return current < new Date(b.endTime) && slotEnd > new Date(b.startTime);
    });

    const isPast = current <= new Date();

    if (!isBooked && !isBlocked && !isPast) {
      slots.push({
        start: current.toISOString(),
        end: slotEnd.toISOString(),
      });
    }

    current = addMinutes(current, SLOT_DURATION);
  }

  return slots;
}

export async function findAvailableSalesUser(
  organizationId: string,
  startTime: Date,
  endTime: Date,
): Promise<string | null> {
  const users = await prisma.user.findMany({
    where: { organizationId, role: "SALES" },
    include: {
      availability: true,
      blockedSlots: {
        where: {
          startTime: { lte: endTime },
          endTime: { gte: startTime },
        },
      },
      bookings: {
        where: {
          startTime: { lte: addMinutes(endTime, BUFFER_TIME) },
          endTime: { gte: addMinutes(startTime, -BUFFER_TIME) },
          status: { not: "CANCELLED" },
        },
      },
    },
  });

  for (const user of users) {
    if (user.bookings.length > 0) continue;
    if (user.blockedSlots.length > 0) continue;

    const dayOfWeek = getDay(startTime);
    const avail = user.availability.find(
      (a) => a.dayOfWeek === dayOfWeek && a.isActive,
    );
    if (!avail) continue;

    const date = format(startTime, "yyyy-MM-dd");
    const availStart = zonedTimeToUtc(
      `${date}T${avail.startTime}:00`,
      avail.timezone || "UTC",
    );
    const availEnd = zonedTimeToUtc(
      `${date}T${avail.endTime}:00`,
      avail.timezone || "UTC",
    );

    if (startTime >= availStart && endTime <= availEnd) {
      return user.id;
    }
  }

  return null;
}

export async function checkBookingConflict(
  userId: string,
  startTime: Date,
  endTime: Date,
  excludeBookingId?: string,
): Promise<boolean> {
  const existing = await prisma.booking.findFirst({
    where: {
      assignedUserId: userId,
      status: { not: "CANCELLED" },
      id: excludeBookingId ? { not: excludeBookingId } : undefined,
      OR: [{ startTime: { lt: endTime }, endTime: { gt: startTime } }],
    },
  });
  return !!existing;
}
