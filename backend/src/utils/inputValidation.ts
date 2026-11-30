// Input Validation and Sanitization Utilities
import { Request, Response, NextFunction } from "express";

/**
 * Validate that a value is a plain string (not an object or array)
 * Prevents NoSQL operator injection like { $ne: null }
 */
export const isValidString = (value: any): boolean => {
  return typeof value === "string" && value.length > 0;
};

/**
 * Validate that a value is a valid MongoDB ObjectId format
 */
export const isValidObjectId = (id: any): boolean => {
  if (typeof id !== "string") return false;
  return /^[0-9a-fA-F]{24}$/.test(id);
};

/**
 * Validate phone number format (9 digits starting with 5, or with 966 prefix)
 */
export const isValidPhoneNumber = (phone: any): boolean => {
  if (typeof phone !== "string") return false;
  
  // Remove whitespace
  const cleaned = phone.replace(/\s/g, "");
  
  // Check if it's either 9665XXXXXXXX or 5XXXXXXXX
  return /^(966)?5[0-9]{8}$/.test(cleaned);
};

/**
 * Validate email format
 */
export const isValidEmail = (email: any): boolean => {
  if (typeof email !== "string") return false;
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Sanitize string input - remove special characters that could be used in attacks
 */
export const sanitizeString = (str: any): string => {
  if (typeof str !== "string") return "";
  
  // Remove any characters that could be dangerous
  return str
    .replace(/[<>\"']/g, "") // Remove HTML/script chars
    .trim();
};

/**
 * Validate that an object doesn't contain NoSQL operators
 */
export const containsNoSQLOperators = (obj: any): boolean => {
  if (typeof obj !== "object" || obj === null) return false;
  
  const dangerousKeys = ["$gt", "$gte", "$lt", "$lte", "$ne", "$eq", "$regex", "$where", "$in", "$nin"];
  
  const checkObject = (o: any): boolean => {
    if (typeof o !== "object" || o === null) return false;
    
    for (const key in o) {
      if (dangerousKeys.includes(key)) {
        return true;
      }
      if (typeof o[key] === "object") {
        if (checkObject(o[key])) {
          return true;
        }
      }
    }
    return false;
  };
  
  return checkObject(obj);
};

/**
 * Middleware: Validate phone number in request body
 */
export const validatePhoneNumber = (req: Request, res: Response, next: NextFunction) => {
  const { phoneNumber } = req.body;
  
  if (!phoneNumber) {
    res.status(400).json({
      success: false,
      message: "PHONE_NUMBER_REQUIRED",
    });
    return;
  }
  
  // Check if phoneNumber is an object (NoSQL injection attempt)
  if (typeof phoneNumber !== "string") {
    console.warn("⚠️ NoSQL injection attempt detected - phoneNumber is not a string:", phoneNumber);
    res.status(400).json({
      success: false,
      message: "Invalid phone number format",
    });
    return;
  }
  
  if (!isValidPhoneNumber(phoneNumber)) {
    res.status(400).json({
      success: false,
      message: "Invalid phone number format",
    });
    return;
  }
  
  next();
};

/**
 * Middleware: Validate ObjectId parameters
 */
export const validateObjectIdParam = (paramName: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const id = req.params[paramName];
    
    if (!id) {
      res.status(400).json({
        success: false,
        message: `${paramName} is required`,
      });
      return;
    }
    
    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: `Invalid ${paramName} format`,
      });
      return;
    }
    
    next();
  };
};

/**
 * Middleware: Detect and block NoSQL injection attempts
 */
export const detectNoSQLInjection = (req: Request, res: Response, next: NextFunction) => {
  // Check request body
  if (req.body && containsNoSQLOperators(req.body)) {
    console.warn("⚠️ NoSQL injection attempt detected in request body:", JSON.stringify(req.body));
    res.status(400).json({
      success: false,
      message: "Invalid request format",
    });
    return;
  }
  
  // Check query parameters
  if (req.query && containsNoSQLOperators(req.query)) {
    console.warn("⚠️ NoSQL injection attempt detected in query params:", JSON.stringify(req.query));
    res.status(400).json({
      success: false,
      message: "Invalid query parameters",
    });
    return;
  }
  
  next();
};

/**
 * Middleware: Sanitize all string inputs in request
 */
export const sanitizeInputs = (req: Request, res: Response, next: NextFunction) => {
  // Sanitize body
  if (req.body) {
    for (const key in req.body) {
      if (typeof req.body[key] === "string") {
        req.body[key] = sanitizeString(req.body[key]);
      }
    }
  }
  
  // Sanitize query params
  if (req.query) {
    for (const key in req.query) {
      if (typeof req.query[key] === "string") {
        req.query[key] = sanitizeString(req.query[key] as string);
      }
    }
  }
  
  next();
};

/**
 * Validate OTP format
 */
export const isValidOTP = (otp: any): boolean => {
  if (typeof otp !== "string") return false;
  return /^[0-9]{6}$/.test(otp);
};

/**
 * Middleware: Validate OTP in request body
 */
export const validateOTP = (req: Request, res: Response, next: NextFunction) => {
  const { otp } = req.body;
  
  if (!otp) {
    res.status(400).json({
      success: false,
      message: "OTP is required",
    });
    return;
  }
  
  if (!isValidOTP(otp)) {
    res.status(400).json({
      success: false,
      message: "Invalid OTP format",
    });
    return;
  }
  
  next();
};
