# 🔒 Security Measures

This document outlines the security measures implemented in the Rohamaa backend API.

## 📋 Table of Contents
1. [NoSQL Injection Protection](#nosql-injection-protection)
2. [XSS Protection](#xss-protection)
3. [Rate Limiting](#rate-limiting)
4. [Input Validation](#input-validation)
5. [Security Headers](#security-headers)
6. [Other Security Measures](#other-security-measures)

---

## 🛡️ NoSQL Injection Protection

### Level 1: express-mongo-sanitize Middleware
**Location**: `src/index.ts` (line 76)

```typescript
app.use(mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    console.warn(`⚠️ Sanitized key detected: ${key} in ${req.path}`);
  },
}));
```

**What it does:**
- Removes any keys that start with `$` (e.g., `$ne`, `$gt`, `$regex`)
- Removes any keys that contain `.` (dot notation attacks)
- Replaces prohibited characters with `_`
- Logs any sanitization attempts for monitoring

**Example Attack Prevented:**
```javascript
// Attacker sends:
POST /api/patient/login
{ "phoneNumber": { "$ne": null } }

// After sanitization:
{ "phoneNumber": { "_ne": null } }  // Harmless object, won't match query
```

---

### Level 2: Custom Input Validation
**Location**: `src/utils/inputValidation.ts`

#### Functions:
1. **`isValidString(value)`**: Ensures value is a plain string
2. **`isValidPhoneNumber(phone)`**: Validates phone number format
3. **`isValidOTP(otp)`**: Validates 6-digit OTP format
4. **`containsNoSQLOperators(obj)`**: Detects NoSQL operators in objects
5. **`detectNoSQLInjection`**: Middleware to block injection attempts

**Example Usage:**
```typescript
// In PatientController.ts
if (!isValidString(phoneNumber)) {
  console.warn("⚠️ Invalid phoneNumber type detected:", typeof phoneNumber);
  return res.status(400).json({ message: "Invalid phone number format" });
}
```

**Attack Scenarios Prevented:**

#### Scenario 1: Operator Injection
```javascript
// Attack:
{ "phoneNumber": { "$gt": "" } }

// Prevention:
// 1. mongoSanitize converts it to { "_gt": "" }
// 2. isValidString() returns false (it's an object, not string)
// 3. Request is rejected with 400 error
```

#### Scenario 2: Regex Injection
```javascript
// Attack:
{ "phoneNumber": { "$regex": ".*" } }

// Prevention:
// 1. mongoSanitize converts it to { "_regex": ".*" }
// 2. isValidString() returns false
// 3. isValidPhoneNumber() would also fail
// 4. Request is rejected
```

#### Scenario 3: Or Operator Injection
```javascript
// Attack:
{ "phoneNumber": { "$or": [{"admin": true}, {"phoneNumber": "966512345678"}] } }

// Prevention:
// 1. mongoSanitize strips $or
// 2. isValidString() rejects the object
// 3. Request is blocked
```

---

### Level 3: Mongoose Schema Protection
**Location**: All model files

**Built-in Protections:**
- Strict schema mode (default): Rejects fields not in schema
- Type casting: Ensures fields match defined types
- Validation: Required fields, enum values, etc.

**Example:**
```typescript
const patientSchema = new Schema({
  phoneNumber: { 
    type: String, 
    required: true,
    unique: true
  }
}, { strict: true });  // Only accepts defined fields
```

---

## 🧪 XSS Protection

### xss-clean Middleware
**Location**: `src/index.ts` (line 79)

```typescript
app.use(xss());
```

**What it does:**
- Sanitizes user input in request body, query params, and URL params
- Removes any HTML/JavaScript code
- Prevents script injection attacks

**Example:**
```javascript
// Attack:
{ "name": "<script>alert('xss')</script>" }

// After sanitization:
{ "name": "" }  // Script tags removed
```

---

## ⏱️ Rate Limiting

**Location**: `src/index.ts` (line 44-51)

```typescript
const limiter = rateLimit({
  max: 100,                    // 100 requests per window
  windowMs: 15 * 60 * 1000,   // 15 minutes
  message: "Too many requests from this IP",
});
app.use("/api", limiter);
```

**Prevents:**
- Brute force attacks
- API abuse
- DDoS attacks

---

## ✅ Input Validation

### Critical Endpoints Protected:

#### 1. Login Endpoint
**Location**: `PatientController.logInPatient`

**Validations:**
- ✅ Phone number is a string (not object)
- ✅ Phone number matches format: `966XXXXXXXXX` or `5XXXXXXXX`
- ✅ No NoSQL operators

#### 2. Signup Endpoint  
**Location**: `PatientController.generateOTPSignup`

**Validations:**
- ✅ Phone number is a string
- ✅ Phone number format is valid
- ✅ All required fields are present
- ✅ ID number format is valid

#### 3. OTP Verification
**Location**: `PatientController.verifyOtp`

**Validations:**
- ✅ Phone number is a string
- ✅ OTP is a string
- ✅ OTP is exactly 6 digits
- ✅ Phone number format is valid

---

## 🔐 Security Headers

**Location**: `src/index.ts` (lines 133-149)

### Headers Set:
1. **Helmet.js**: Sets 15+ security headers automatically
2. **HSTS**: Force HTTPS in production
3. **X-Content-Type-Options**: Prevent MIME sniffing
4. **X-Frame-Options**: Prevent clickjacking
5. **X-XSS-Protection**: Browser XSS filter
6. **Referrer-Policy**: Control referrer information

---

## 🛡️ Other Security Measures

### 1. HPP (HTTP Parameter Pollution)
**Location**: `src/index.ts` (line 82)

```typescript
app.use(hpp());
```

Prevents duplicate parameter attacks.

### 2. CORS Configuration
**Location**: `src/index.ts` (lines 54-73)

- Whitelist specific origins
- Restrict HTTP methods
- Credentials handling

### 3. MongoDB Connection Security
**Location**: `src/index.ts` (lines 171-178)

```typescript
const mongoOptions = {
  autoIndex: false,        // Don't build indexes in production
  maxPoolSize: 10,         // Limit connections
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
};
```

### 4. Request Logging
**Location**: `src/index.ts` (lines 92-98)

- Morgan middleware for request logging
- Different logging levels for dev/prod
- Helps detect attack patterns

---

## 🚨 Attack Detection & Logging

All security violations are logged with warnings:

```typescript
console.warn("⚠️ NoSQL injection attempt detected");
console.warn("⚠️ Invalid phoneNumber type detected:", typeof phoneNumber);
console.warn("⚠️ Sanitized key detected: $ne in /api/patient/login");
```

**Monitor these logs** in production to detect attack attempts!

---

## ✅ Security Checklist

- [x] NoSQL injection protection (3 layers)
- [x] XSS protection
- [x] CSRF protection (via CORS)
- [x] Rate limiting
- [x] Input validation
- [x] Security headers
- [x] Parameter pollution prevention
- [x] Request logging
- [x] Strict JSON parsing
- [x] Type checking for critical inputs

---

## 🔍 Testing Security

### Test NoSQL Injection:
```bash
# Should be BLOCKED:
curl -X POST http://localhost:3001/api/patient/login \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": {"$ne": null}}'

# Expected Response: 400 Bad Request
# Expected Log: ⚠️ Invalid phoneNumber type detected: object
```

### Test Rate Limiting:
```bash
# Send 101 requests rapidly:
for i in {1..101}; do
  curl -X GET http://localhost:3001/api/
done

# After 100 requests: 429 Too Many Requests
```

---

## 📊 Security Levels Summary

| Attack Type | Protection Level | Layers |
|------------|------------------|--------|
| NoSQL Injection | ⭐⭐⭐⭐⭐ | 3 layers |
| XSS | ⭐⭐⭐⭐⭐ | 2 layers |
| CSRF | ⭐⭐⭐⭐ | CORS |
| Brute Force | ⭐⭐⭐⭐ | Rate limiting |
| Parameter Pollution | ⭐⭐⭐⭐⭐ | HPP |
| Clickjacking | ⭐⭐⭐⭐⭐ | X-Frame-Options |

---

## 🔄 Maintenance

### Regular Security Tasks:
1. **Monitor logs** for attack attempts
2. **Update dependencies** monthly (`npm audit`)
3. **Review rate limits** based on traffic
4. **Test security measures** regularly
5. **Keep this document updated**

### Commands:
```bash
# Check for vulnerabilities
npm audit

# Fix vulnerabilities automatically
npm audit fix

# Check outdated packages
npm outdated
```

---

## 📚 References

- [OWASP NoSQL Injection](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/07-Input_Validation_Testing/05.6-Testing_for_NoSQL_Injection)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [Mongoose Security](https://mongoosejs.com/docs/guide.html#strict)

---

**Last Updated**: January 2026
**Security Level**: ⭐⭐⭐⭐⭐ (Production Ready)
