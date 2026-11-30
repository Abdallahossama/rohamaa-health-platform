import Attendance from "../models/AttendanceModel";
import { Types } from "mongoose";

class AttendanceService {
  async checkIn(data: {
    campaignId: string;
    volunteerId: string;
    type: "rohamaa" | "health";
    dayNumber: number;
    sessionDate: Date;
    notes?: string;
  }) {
    return await Attendance.create({
      ...data,
      checkIn: new Date(),
    });
  }

  async checkOut(attendanceId: string) {
    return await Attendance.findByIdAndUpdate(
      attendanceId,
      { checkOut: new Date() },
      { new: true }
    );
  }

  async getAttendanceByCampaign(
    campaignId: string,
    type?: "rohamaa" | "health"
  ) {
    const query: any = { campaignId: new Types.ObjectId(campaignId) };
    if (type) {
      query.type = type;
    }

    return await Attendance.find(query)
      .populate("volunteerId", "name email phone")
      .sort({ dayNumber: 1, checkIn: -1 });
  }

  async getVolunteerAttendance(volunteerId: string) {
    return await Attendance.find({ volunteerId })
      .populate("campaignId", "campaignName date executionLocation")
      .sort({ sessionDate: -1 });
  }

  async updateAttendanceStatus(
    attendanceId: string,
    status: "present" | "absent" | "late"
  ) {
    return await Attendance.findByIdAndUpdate(
      attendanceId,
      { status },
      { new: true }
    );
  }

  // Returns all attendance records for a specific day of a campaign
  async getAttendanceByDay(campaignId: string, dayNumber: number) {
    return await Attendance.find({
      campaignId: new Types.ObjectId(campaignId),
      dayNumber,
    })
      .populate("volunteerId", "name email phone")
      .sort({ checkIn: 1 });
  }

  // Returns records grouped by day with attendance counts
  async getAttendanceGroupedByDay(campaignId: string) {
    const records = await Attendance.find({
      campaignId: new Types.ObjectId(campaignId),
    }).sort({ dayNumber: 1, checkIn: 1 });

    const grouped: Record<
      number,
      {
        dayNumber: number;
        sessionDate: Date | null;
        total: number;
        checkedOut: number;
        records: typeof records;
      }
    > = {};

    for (const record of records) {
      const day = record.dayNumber;
      if (!grouped[day]) {
        grouped[day] = {
          dayNumber: day,
          sessionDate: record.sessionDate,
          total: 0,
          checkedOut: 0,
          records: [],
        };
      }
      grouped[day].total += 1;
      if (record.checkOut) grouped[day].checkedOut += 1;
      grouped[day].records.push(record);
    }

    return Object.values(grouped).sort((a, b) => a.dayNumber - b.dayNumber);
  }

  // Returns all days a specific person (by email) attended within a campaign
  async getPersonAttendanceHistory(campaignId: string, email: string) {
    return await Attendance.find({
      campaignId: new Types.ObjectId(campaignId),
      "volunteerInfo.email": email,
    }).sort({ dayNumber: 1 });
  }

  // Public check-in — no authentication required
  async publicCheckIn(data: {
    campaignId: string;
    name: string;
    email: string;
    dayNumber: number;
    sessionDate: Date;
    signature?: string;
  }) {
    // Duplicate check is per (campaign + day + email)
    const existing = await Attendance.findOne({
      campaignId: new Types.ObjectId(data.campaignId),
      dayNumber: data.dayNumber,
      "volunteerInfo.email": data.email,
    });

    if (existing) {
      throw new Error("You have already checked in for this day");
    }

    return await Attendance.create({
      campaignId: new Types.ObjectId(data.campaignId),
      volunteerId: null,
      type: "rohamaa",
      dayNumber: data.dayNumber,
      sessionDate: data.sessionDate,
      checkIn: new Date(),
      volunteerInfo: {
        name: data.name,
        email: data.email,
        signatureCheckIn: data.signature || undefined,
      },
    });
  }

  // Public check-out — no authentication required
  async publicCheckOut(data: {
    campaignId: string;
    name: string;
    email: string;
    dayNumber: number;
    signature?: string;
  }) {
    const attendance = await Attendance.findOne({
      campaignId: new Types.ObjectId(data.campaignId),
      dayNumber: data.dayNumber,
      "volunteerInfo.email": data.email,
      checkOut: null,
    });

    if (!attendance) {
      throw new Error("No active check-in found for this day, or already checked out");
    }

    attendance.checkOut = new Date();
    if (attendance.volunteerInfo && data.signature) {
      attendance.volunteerInfo.signatureCheckOut = data.signature;
    }

    await attendance.save();
    return attendance;
  }
}

export default new AttendanceService();
