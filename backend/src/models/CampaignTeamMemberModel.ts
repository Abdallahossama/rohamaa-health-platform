import { Document, Schema, model } from "mongoose";

export interface ICampaignTeamMember extends Document {
  name: string;
  roleEn: "team_leader" | "supervisor" | "initiative_leader";
  roleAr: "قائد الفريق" | "المشرفين" | "مسؤولين المبادرة";
}

const campaignTeamMemberSchema = new Schema<ICampaignTeamMember>({
  name: {
    type: String,
    required: [true, "Team member name is required"],
    trim: true,
  },
  roleEn: {
    type: String,
    required: [true, "English role is required"],
    enum: ["team_leader", "supervisor", "initiative_leader"],
  },
  roleAr: {
    type: String,
    required: [true, "Arabic role is required"],
    enum: ["قائد الفريق", "المشرفين", "مسؤولين المبادرة"],
  },
});

const CampaignTeamMemberModel = model<ICampaignTeamMember>(
  "CampaignTeamMember",
  campaignTeamMemberSchema
);

export default CampaignTeamMemberModel;
