class patientService {
  private readonly apiKey = process.env.SMS_API_KEY || "";
  private readonly username = process.env.SMS_USERNAME || "";
  private readonly sender = process.env.SMS_SENDER || "";

  calcAge = (date: string) => {
    if (!date) return 0;
    const birthDate = new Date(date);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  async sendSMS(message: string, numbers: string) {
    const url = `https://www.mora-sa.com/api/v1/sendsms?api_key=${encodeURIComponent(
      this.apiKey
    )}&username=${encodeURIComponent(
      this.username
    )}&message=${encodeURIComponent(message)}&sender=${encodeURIComponent(
      this.sender
    )}&numbers=${encodeURIComponent(numbers)}&response=text`;
    try {   
      const response = await fetch(url);
      const text = await response.text();
    } catch (error) {
      console.error("Error sending SMS:", error);
    }
  }

  async sendPatientNotes (patientNotes:string, phoneNumber:string) {
    const message = `ملاحظاتك الصحية من رحماء: ${patientNotes}`;
    await this.sendSMS(message, phoneNumber);
    return true;
   }

  async generateOTP(number: string) {
    if (process.env.NODE_ENV === "development") {
      return `111111`;
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await this.sendSMS(`رمز التحقق الخاص بك هو: ${otp}`, number);
    return otp;
  }
}

export default new patientService();
