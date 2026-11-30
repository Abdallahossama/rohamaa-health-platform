import { Document, Schema, model } from "mongoose";

interface IBaseReport {
  campaignId: Schema.Types.ObjectId;
}

export interface IStartReport extends IBaseReport {
  campaignName: string; // اسم البرنامج
  relation: string; // الارتباط والعلاقة
  city: string; // نطاق التنفيذ الجغرافي
  programDescription: string; // وصف البرنامج
  activities: string[]; // الأنشطة
  programGoal: string; // هدف البرنامج
  programImportance: string; // أهمية البرنامج
  targetAudience: string; // المستهدفون
  targetCount: string; // عدد المستهدفين ونوعهم
  executionLocation: string; // موقع التنفيذ
  executionDate: Date; // تاريخ التنفيذ
  executionDuration: string; // مدة البرنامج
  programResources: string[]; // موارد البرنامج
  programCosts: number; // تكاليف البرنامج
  // Add detailed arrays for the frontend
  programCostDetails: {
    item: string;
    quantity: number;
    unitCost: number;
    total: number;
    notes: string;
  }[];
  participantDetails: {
    role: string;
    task: string;
    need: number;
  }[];
  // Legacy fields for backward compatibility
  participantsRoles: string; // المشاركون وأدوارهم
  needs: string; // الاحتياج
  statement: string; // البيان
  task: string; // المهمة
  cost: number; // التكلفة
  count: number; // العدد
  total: number; // الإجمالي
}

export interface IEndReport extends IBaseReport {
  campaignName?: string;
  executionDate?: string;
  executionDuration?: string;
  city?: string;
  region?: string;
  executionLocation?: string;
  mainPartner?: string;
  strategicGoal?: string;
  operationalPlan?: string;
  mainGoal?: string;
  detailedGoals?: string[];
  volunteersCount?: number;
  beneficiariesCount?: number;
  testsCount?: number;
  total?: number;
  executedActivities?: string[];
  images?: Array<{
    imageUrl: string;
    cloudinaryPublicId: string;
  }>;
  googleDriveLink?: string;
}

const baseReportSchema = {
  campaignId: {
    type: Schema.Types.ObjectId,
    ref: "MedicalCampaign",
    required: true,
  },
};

const startReportSchema = new Schema({
  ...baseReportSchema,
  campaignName: { type: String, required: false, trim: true },
  relation: { type: String, required: false, trim: true },
  city: { type: String, required: false, trim: true },
  programDescription: { type: String, required: false, trim: true },
  activities: [{ type: String, required: false }],
  programGoal: { type: String, required: false, trim: true },
  programImportance: { type: String, required: false, trim: true },
  targetAudience: { type: String, required: false, trim: true },
  targetCount: { type: String, required: false, trim: true },
  executionLocation: { type: String, required: false, trim: true },
  executionDate: { type: String, required: false },
  executionDuration: { type: String, required: false, trim: true },
  programResources: [{ type: String, required: false }],
  programCosts: { type: Number, required: false },
  // Add detailed arrays for the frontend
  programCostDetails: [
    {
      item: { type: String, required: false },
      quantity: { type: Number, required: false },
      unitCost: { type: Number, required: false },
      total: { type: Number, required: false },
      notes: { type: String, required: false },
    },
  ],
  participantDetails: [
    {
      role: { type: String, required: false },
      task: { type: String, required: false },
      need: { type: Number, required: false },
    },
  ],
  // Legacy fields for backward compatibility
  participantsRoles: { type: String, required: false, trim: true },
  needs: { type: String, required: false, trim: true },
  statement: { type: String, required: false, trim: true },
  task: { type: String, required: false, trim: true },
  cost: { type: Number, required: false },
  count: { type: Number, required: false },
  total: { type: Number, required: false },
});

const endReportSchema = new Schema({
  ...baseReportSchema,
  campaignName: { type: String, required: false, trim: true },
  executionDate: { type: String, required: false },
  executionDuration: { type: String, required: false, trim: true },
  city: { type: String, required: false, trim: true },
  region: { type: String, required: false, trim: true },
  executionLocation: { type: String, required: false, trim: true },
  mainPartner: { type: String, required: false, trim: true },
  strategicGoal: { type: String, required: false, trim: true },
  operationalPlan: { type: String, required: false, trim: true },
  mainGoal: { type: String, required: false, trim: true },
  detailedGoals: [{ type: String, required: false }],
  volunteersCount: { type: Number, required: false },
  beneficiariesCount: { type: Number, required: false },
  testsCount: { type: Number, required: false },
  total: { type: Number, required: false },
  executedActivities: [{ type: String, required: false }],
  images: [
    {
      imageUrl: { type: String, required: false },
      cloudinaryPublicId: { type: String, required: false },
    },
  ],
  googleDriveLink: { type: String, required: false, trim: true },
});

// Add indexes for better query performance
// startReportSchema.index({ campaignId: 1, submissionDate: -1 });
// endReportSchema.index({ campaignId: 1, submissionDate: -1 });

export const StartReport = model<IStartReport & Document>(
  "StartReport",
  startReportSchema
);
export const EndReport = model<IEndReport & Document>(
  "EndReport",
  endReportSchema
);
