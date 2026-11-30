import { Request, Response, NextFunction } from "express";

const validateMedicalCampaign = (
  req: Request,
  res: Response,
  next: NextFunction
): any => {
  const { campaignName, date, executionLocation, city, region, status } =
    req.body;

  // Check for core required fields that actually exist in the model
  const missingFields: string[] = [];

  if (!campaignName || campaignName.trim() === "") {
    missingFields.push("campaignName");
  }
  if (!date || date.trim() === "") {
    missingFields.push("date");
  }
  if (!executionLocation || executionLocation.trim() === "") {
    missingFields.push("executionLocation");
  }
  if (!city || city.trim() === "") {
    missingFields.push("city");
  }
  if (!region || region.trim() === "") {
    missingFields.push("region");
  }

  if (missingFields.length > 0) {
    return res.status(400).json({
      success: false,
      error: `Missing required fields: ${missingFields.join(", ")}`,
      message: "يرجى تعبئة جميع الحقول المطلوبة",
    });
  }

  // Validate status if provided
  const validStatuses = ["لم تبدأ", "قيد التنفيذ", "تمت", "ملغي"];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      error: "Invalid status value",
      message: "حالة الحملة غير صحيحة",
    });
  }

  // Proceed to the next middleware or controller
  next();
};

export default validateMedicalCampaign;
