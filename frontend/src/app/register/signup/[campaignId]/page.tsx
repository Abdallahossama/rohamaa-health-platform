"use client";
import { useState, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronsUpDown, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import nationalities from "./nationalities.json";
import { signupPatient, generateOTPSignup } from "@/api/patient";
import { useParams, useRouter } from "next/navigation";
import Script from "next/script";
import { useTranslation } from "react-i18next";
import { translateError } from "@/utils/errorTranslation";

interface ApiError {
  message: string;
}

export default function SignupPage() {
  const { t, i18n } = useTranslation();
  const { campaignId } = useParams();
  const router = useRouter();

  // Direction support
  const dir = i18n.language === "ar" ? "rtl" : "ltr";
  const textAlign = i18n.language === "ar" ? "text-right" : "text-left";

  const [isOtp, setIsOtp] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    fullName: "",
    idType: "",
    idNumber: "",
    phone: "",
    birthDate: "",
    region: "",
    gender: "",
    city: "",
    nationality: "",
    district: "",
    maritalStatus: "",
  });
  const [waitingNumber, setWaitingNumber] = useState<string | null>(null);
  const [openRegion, setOpenRegion] = useState(false);
  const [openCity, setOpenCity] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [nationalityPopoverOpen, setNationalityPopoverOpen] = useState(false);
  const [nationalitySearch, setNationalitySearch] = useState("");
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const filteredNationalities = useMemo(() => {
    if (!nationalitySearch.trim()) {
      return nationalities;
    }
    const searchLower = nationalitySearch.toLowerCase().trim();
    return nationalities.filter(
      (n) =>
        n.nationality_en.toLowerCase().includes(searchLower) ||
        n.natianality_ar.includes(nationalitySearch.trim()) ||
        n.country_en.toLowerCase().includes(searchLower) ||
        n.country_ar.includes(nationalitySearch.trim())
    );
  }, [nationalitySearch]);

  // Define Saudi Arabia regions with bilingual support
  const saudiRegionsData = [
    { ar: "منطقة الرياض", en: "Riyadh Region" },
    { ar: "منطقة مكة المكرمة", en: "Makkah Region" },
    { ar: "المنطقة الشرقية", en: "Eastern Region" },
    { ar: "منطقة عسير", en: "Asir Region" },
    { ar: "منطقة المدينة المنورة", en: "Madinah Region" },
    { ar: "منطقة القصيم", en: "Qassim Region" },
    { ar: "منطقة حائل", en: "Hail Region" },
    { ar: "منطقة تبوك", en: "Tabuk Region" },
    { ar: "المنطقة الحدود الشمالية", en: "Northern Borders Region" },
    { ar: "منطقة جازان", en: "Jazan Region" },
    { ar: "منطقة نجران", en: "Najran Region" },
    { ar: "منطقة الباحة", en: "Al-Bahah Region" },
    { ar: "منطقة الجوف", en: "Al-Jouf Region" },
  ];

  // Get regions in current language
  const saudiRegions = saudiRegionsData.map((r) =>
    dir === "rtl" ? r.ar : r.en
  );

  // Region to cities mapping with bilingual support
  const regionToCitiesData: {
    [key: string]: Array<{ ar: string; en: string }>;
  } = {
    "منطقة الرياض": [
      { ar: "الرياض", en: "Riyadh" },
      { ar: "الخرج", en: "Al-Kharj" },
      { ar: "الدوادمي", en: "Ad-Dawadmi" },
      { ar: "الزلفي", en: "Az-Zulfi" },
      { ar: "شقراء", en: "Shaqra" },
      { ar: "حوطة بني تميم", en: "Hotat Bani Tamim" },
      { ar: "المجمعة", en: "Al-Majmaah" },
      { ar: "الدلم", en: "Ad-Dilam" },
      { ar: "القويعية", en: "Al-Quwayiyah" },
      { ar: "وادي الدواسر", en: "Wadi Ad-Dawasir" },
      { ar: "السليل", en: "As-Sulayyil" },
      { ar: "الحريق", en: "Al-Hariq" },
      { ar: "حريملاء", en: "Huraymila" },
      { ar: "ضرما", en: "Dhurma" },
      { ar: "المزاحمية", en: "Al-Muzahmiyya" },
      { ar: "رماح", en: "Rumah" },
      { ar: "ثادق", en: "Thadiq" },
      { ar: "الدرعية", en: "Ad-Diriyah" },
      { ar: "العيينة", en: "Al-Uyaynah" },
      { ar: "إرقة", en: "Irqah" },
    ],
    "منطقة مكة المكرمة": [
      { ar: "مكة المكرمة", en: "Makkah" },
      { ar: "جدة", en: "Jeddah" },
      { ar: "الطائف", en: "Taif" },
      { ar: "القنفذة", en: "Al-Qunfudhah" },
      { ar: "الليث", en: "Al-Lith" },
      { ar: "رابغ", en: "Rabigh" },
      { ar: "خليص", en: "Khulais" },
      { ar: "الجموم", en: "Al-Jumum" },
      { ar: "بحرة", en: "Bahrah" },
      { ar: "الكامل", en: "Al-Kamil" },
      { ar: "المويه", en: "Al-Muwayh" },
      { ar: "ميسان", en: "Maysan" },
      { ar: "فيفاء", en: "Fifa" },
      { ar: "العرضة", en: "Al-Ardah" },
      { ar: "الخرمة", en: "Al-Khurmah" },
      { ar: "رنية", en: "Ranyah" },
      { ar: "تربة", en: "Turbah" },
      { ar: "الموية", en: "Al-Mawiyah" },
      { ar: "بارق", en: "Bariq" },
      { ar: "ثول", en: "Thuwal" },
      { ar: "أضم", en: "Adham" },
    ],
    "المنطقة الشرقية": [
      { ar: "الدمام", en: "Dammam" },
      { ar: "الخبر", en: "Khobar" },
      { ar: "الظهران", en: "Dhahran" },
      { ar: "الجبيل", en: "Jubail" },
      { ar: "القطيف", en: "Qatif" },
      { ar: "سيهات", en: "Saihat" },
      { ar: "النعيرية", en: "An-Nuayriyah" },
      { ar: "الهفوف", en: "Al-Hofuf" },
      { ar: "المبرز", en: "Al-Mubarraz" },
      { ar: "حفر الباطن", en: "Hafar Al-Batin" },
      { ar: "الخفجي", en: "Khafji" },
      { ar: "رأس تنورة", en: "Ras Tanura" },
      { ar: "بقيق", en: "Buqayq" },
      { ar: "العيون", en: "Al-Oyun" },
      { ar: "الأحساء", en: "Al-Ahsa" },
      { ar: "تاروت", en: "Tarout" },
      { ar: "دارين", en: "Darin" },
      { ar: "صفوى", en: "Safwa" },
      { ar: "عنك", en: "Anak" },
    ],
    "منطقة عسير": [
      { ar: "أبها", en: "Abha" },
      { ar: "خميس مشيط", en: "Khamis Mushait" },
      { ar: "بيشة", en: "Bisha" },
      { ar: "النماص", en: "An-Namas" },
      { ar: "سراة عبيدة", en: "Sarat Abidah" },
      { ar: "أحد رفيدة", en: "Ahad Rifaidah" },
      { ar: "تنومة", en: "Tanomah" },
      { ar: "ظهران الجنوب", en: "Dhahran Al-Janoub" },
      { ar: "بللسمر", en: "Balasamr" },
      { ar: "تثليث", en: "Tathlith" },
      { ar: "طريب", en: "Tareeb" },
      { ar: "البرك", en: "Al-Birk" },
      { ar: "المجاردة", en: "Al-Majardah" },
      { ar: "رجال ألمع", en: "Rijal Alma" },
      { ar: "محايل", en: "Muhayil" },
      { ar: "بارق", en: "Bariq" },
    ],
    "منطقة المدينة المنورة": [
      { ar: "المدينة المنورة", en: "Madinah" },
      { ar: "ينبع", en: "Yanbu" },
      { ar: "العلا", en: "Al-Ula" },
      { ar: "مهد الذهب", en: "Mahd Adh-Dhahab" },
      { ar: "الحناكية", en: "Al-Henakiyah" },
      { ar: "بدر", en: "Badr" },
      { ar: "خيبر", en: "Khaybar" },
      { ar: "وادي الفرع", en: "Wadi Al-Fara" },
      { ar: "المهد", en: "Al-Mahd" },
      { ar: "العيص", en: "Al-Ais" },
      { ar: "تيماء", en: "Tayma" },
      { ar: "املج", en: "Umluj" },
      { ar: "الوجه", en: "Al-Wajh" },
      { ar: "ضبا", en: "Duba" },
      { ar: "حقل", en: "Haql" },
      { ar: "البدع", en: "Al-Bad" },
    ],
    "منطقة القصيم": [
      { ar: "بريدة", en: "Buraidah" },
      { ar: "عنيزة", en: "Unaizah" },
      { ar: "الرس", en: "Ar-Rass" },
      { ar: "المذنب", en: "Al-Mithnab" },
      { ar: "البكيرية", en: "Al-Bukayriyah" },
      { ar: "البدائع", en: "Al-Badai" },
      { ar: "الخبراء", en: "Al-Khabra" },
      { ar: "رياض الخبراء", en: "Riyadh Al-Khabra" },
      { ar: "عيون الجواء", en: "Uyun Al-Jiwa" },
      { ar: "الشماسية", en: "Ash-Shimasiyah" },
      { ar: "عقلة الصقور", en: "Uqlat As-Suqur" },
      { ar: "الأسياح", en: "Al-Asyah" },
      { ar: "الشنان", en: "Ash-Shinan" },
      { ar: "ضرية", en: "Dhariyah" },
      { ar: "النبهانية", en: "An-Nabhaniyah" },
    ],
    "منطقة حائل": [
      { ar: "حائل", en: "Hail" },
      { ar: "بقعاء", en: "Baqa" },
      { ar: "الغزالة", en: "Al-Ghazalah" },
      { ar: "الشنان", en: "Ash-Shinan" },
      { ar: "السليمي", en: "As-Sulaymi" },
      { ar: "موقق", en: "Mauqaq" },
      { ar: "الشملي", en: "Ash-Shamli" },
      { ar: "جبة", en: "Jubbah" },
      { ar: "الحائط", en: "Al-Hait" },
      { ar: "الحليفة السفلى", en: "Al-Hufayfah As-Sufla" },
      { ar: "سميراء", en: "Simira" },
      { ar: "الروضة", en: "Ar-Rawdah" },
      { ar: "تربة", en: "Turbah" },
    ],
    "منطقة تبوك": [
      { ar: "تبوك", en: "Tabuk" },
      { ar: "الوجه", en: "Al-Wajh" },
      { ar: "أملج", en: "Umluj" },
      { ar: "ضبا", en: "Duba" },
      { ar: "حقل", en: "Haql" },
      { ar: "تيماء", en: "Tayma" },
      { ar: "البدع", en: "Al-Bad" },
      { ar: "شرما", en: "Sharma" },
      { ar: "نيوم", en: "NEOM" },
      { ar: "علقان", en: "Alqan" },
      { ar: "أبو راكة", en: "Abu Rakah" },
    ],
    "المنطقة الحدود الشمالية": [
      { ar: "عرعر", en: "Arar" },
      { ar: "رفحاء", en: "Rafha" },
      { ar: "طريف", en: "Turaif" },
      { ar: "العويقيلة", en: "Al-Uwayqilah" },
    ],
    "منطقة جازان": [
      { ar: "جازان", en: "Jazan" },
      { ar: "صبيا", en: "Sabya" },
      { ar: "أبو عريش", en: "Abu Arish" },
      { ar: "صامطة", en: "Samtah" },
      { ar: "أحد المسارحة", en: "Ahad Al-Masarihah" },
      { ar: "الدرب", en: "Ad-Darb" },
      { ar: "بيش", en: "Baysh" },
      { ar: "العارضة", en: "Al-Aridah" },
      { ar: "ضمد", en: "Damad" },
      { ar: "الريث", en: "Ar-Rayth" },
      { ar: "فرسان", en: "Farasan" },
      { ar: "العيدابي", en: "Al-Aidabi" },
      { ar: "الداير", en: "Ad-Dayer" },
      { ar: "الحقو", en: "Al-Haqw" },
      { ar: "هروب", en: "Harub" },
    ],
    "منطقة نجران": [
      { ar: "نجران", en: "Najran" },
      { ar: "شرورة", en: "Sharurah" },
      { ar: "حبونا", en: "Habuna" },
      { ar: "بدر الجنوب", en: "Badr Al-Janoub" },
      { ar: "ثار", en: "Thar" },
      { ar: "الخرخير", en: "Al-Khurkhair" },
      { ar: "يدمة", en: "Yadamah" },
      { ar: "الحصينية", en: "Al-Husayniyah" },
    ],
    "منطقة الباحة": [
      { ar: "الباحة", en: "Al-Bahah" },
      { ar: "بلجرشي", en: "Baljurashi" },
      { ar: "المندق", en: "Al-Mandaq" },
      { ar: "القرى", en: "Al-Qura" },
      { ar: "العقيق", en: "Al-Aqiq" },
      { ar: "الحجرة", en: "Al-Hajrah" },
      { ar: "غامد الزناد", en: "Ghamid Az-Zinad" },
      { ar: "بني حسن", en: "Bani Hassan" },
    ],
    "منطقة الجوف": [
      { ar: "سكاكا", en: "Sakaka" },
      { ar: "القريات", en: "Al-Qurayyat" },
      { ar: "دومة الجندل", en: "Dumat Al-Jandal" },
      { ar: "طبرجل", en: "Tabarjal" },
      { ar: "صوير", en: "Suwayr" },
    ],
  };

  // Get current language mapping
  const regionToCities: { [key: string]: string[] } = {};
  Object.keys(regionToCitiesData).forEach((regionAr) => {
    const regionEn =
      saudiRegionsData.find((r) => r.ar === regionAr)?.en || regionAr;
    const regionKey = dir === "rtl" ? regionAr : regionEn;
    regionToCities[regionKey] = regionToCitiesData[regionAr].map((city) =>
      dir === "rtl" ? city.ar : city.en
    );
  });

  useEffect(() => {
    localStorage.setItem("theme", "light");
    // When region changes, update the cities within that region
    if (formData.region) {
      const citiesInRegion = regionToCities[formData.region] || [];
      setCities(citiesInRegion);
    } else {
      setCities([]);
    }
  }, [formData.region]);

  const requiredFields = [
    "fullName",
    "idType",
    "idNumber",
    "phone",
    "birthDate",
    "region",
    "gender",
    "city",
    "nationality",
    "district",
    "maritalStatus",
  ];

  const handelGenerateOTPSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setFieldErrors({});
    setIsLoading(true);

    const errors: { [key: string]: string } = {};

    // Check all required fields and collect errors
    const fieldLabels: { [key: string]: string } = {
      fullName: t("patient.signup.fullName"),
      idType: t("patient.signup.idType"),
      idNumber: t("patient.signup.idNumber"),
      phone: t("patient.signup.phone"),
      birthDate: t("patient.signup.birthDate"),
      region: t("patient.signup.region"),
      gender: t("patient.signup.gender"),
      city: t("patient.signup.city"),
      nationality: t("patient.signup.nationality"),
      district: t("patient.signup.district"),
      maritalStatus: t("patient.signup.maritalStatus"),
    };

    for (const field of requiredFields) {
      if (!formData[field as keyof typeof formData]) {
        errors[field] = t("patient.signup.enter_field", {
          field: fieldLabels[field],
        });
      }
    }

    // Validate ID number (must be alphanumeric, max 10 characters)
    if (formData.idNumber) {
      if (!/^[a-zA-Z0-9]+$/.test(formData.idNumber)) {
        errors.idNumber = t("patient.signup.id_alphanumeric_only");
      } else if (formData.idNumber.length > 10) {
        errors.idNumber = t("patient.signup.id_extra_characters", {
          count: formData.idNumber.length - 10,
        });
      }
    }

    // Validate phone number format
    if (formData.phone) {
      if (!formData.phone.startsWith("5")) {
        errors.phone = t("patient.login.phone_starts_5");
      } else if (formData.phone.length < 9) {
        const missingDigits = 9 - formData.phone.length;
        let errorMessage = t("patient.login.phone_needs_digits", {
          count: missingDigits,
        });
        
        // Fallback: If interpolation fails, manually replace {count}
        if (errorMessage.includes('{count}')) {
          errorMessage = errorMessage.replace('{count}', missingDigits.toString());
          console.warn('[Signup] Interpolation failed, using manual replacement');
        }
        
        errors.phone = errorMessage;
      } else if (formData.phone.length > 9) {
        const extraDigits = formData.phone.length - 9;
        let errorMessage = t("patient.login.phone_extra_digits", {
          count: extraDigits,
        });
        
        // Fallback: If interpolation fails, manually replace {count}
        if (errorMessage.includes('{count}')) {
          errorMessage = errorMessage.replace('{count}', extraDigits.toString());
        }
        
        errors.phone = errorMessage;
      } else if (!/^5[0-9]{8}$/.test(formData.phone)) {
        errors.phone = t("patient.login.phone_numbers_only");
      }
    }

    // If there are errors, show them and stop
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setGeneralError(t("patient.signup.fix_errors"));
      setIsLoading(false);
      // Scroll to first error
      const firstErrorField = Object.keys(errors)[0];
      const element = document.querySelector(`[name="${firstErrorField}"]`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    try {
      // Always prepend 966 to the phone number
      const fullPhoneNumber = `966${formData.phone}`;

      const dataToSave = {
        ...formData,
        phone: fullPhoneNumber,
        campaignId,
      };

      localStorage.setItem("pendingPatient", JSON.stringify(dataToSave));

      const response = await generateOTPSignup(fullPhoneNumber, campaignId as string);

      // Check if user should be redirected to login
      if (response.shouldRedirectToLogin) {
        const translatedMessage = translateError(response.message, t);
        setGeneralError(translatedMessage);
        
        // Store phone number for login page
        localStorage.setItem("redirectPhone", formData.phone);
        
        // Redirect after 2 seconds
        setTimeout(() => {
          router.push(`/register/login/${campaignId}`);
        }, 2000);
        return;
      }

      setIsOtp(true);
      setFieldErrors({});
      setGeneralError(null);
    } catch (err) {
      const error = err as any;
      const translatedError = translateError(error.message, t, {
        waitingNumber: error.waitingNumber || '',
        status: error.status || ''
      });
      setGeneralError(translatedError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtpAndSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    setIsLoading(true);

    // Validate OTP
    if (!otp) {
      setOtpError(t("patient.login.enter_otp"));
      setIsLoading(false);
      return;
    }

    if (otp.length !== 6) {
      setOtpError(t("patient.login.otp_must_be_6", { count: otp.length }));
      setIsLoading(false);
      return;
    }

    if (!/^[0-9]{6}$/.test(otp)) {
      setOtpError(t("patient.login.otp_numbers_only"));
      setIsLoading(false);
      return;
    }

    try {
      const patientData = localStorage.getItem("pendingPatient");
      if (!patientData) {
        setOtpError(t("patient.signup.data_error"));
        setIsLoading(false);
        return;
      }
      const parsedData = JSON.parse(patientData);
      // Always prepend 966 to the phone number for signup
      const fullPhoneNumber = `966${parsedData.phone.replace(/^966/, "")}`;

      const res = await signupPatient({
        ...parsedData,
        phoneNumber: fullPhoneNumber,
        otp,
      });
      // Set waitingNumber to the queueNumber only
      setWaitingNumber(res.waitingNumber);
      setIsOtp(false);
      setOtpError(null);
    } catch (err) {
      const error = err as any;
      const translatedError = translateError(error.message, t, {
        waitingNumber: error.waitingNumber || '',
        status: error.status || ''
      });
      setOtpError(translatedError);
    } finally {
      setIsLoading(false);
    }
  };

  if (isOtp) {
    return (
      <>
        {" "}
        <Script id="set-theme" strategy="beforeInteractive">
          {`try { localStorage.setItem("theme", "light"); } catch(e) {}`}
        </Script>
        <div
          className="container h-[100vh] flex flex-col justify-center mx-auto p-4 text-center"
          dir={dir}
        >
          <div className="container w-[70%] mx-auto p-4 flex flex-col justify-center h-[100vh] align-center">
            <h2 className="text-xl font-bold mb-4 text-center">
              {t("patient.signup.enter_otp_title")}
            </h2>
            <p className="text-sm text-gray-600 mb-6 text-center">
              {t("patient.signup.otp_sent_message")}
            </p>
            <form
              onSubmit={handleVerifyOtpAndSignup}
              className="flex flex-col justify-center gap-4"
            >
              <input
                type="text"
                value={otp}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  setOtp(value);
                  if (otpError) setOtpError(null);
                }}
                maxLength={6}
                className={`border-2 rounded-2xl w-[50%] max-sm:w-[80%] mx-auto h-12 text-center text-2xl tracking-widest transition-colors ${
                  otpError
                    ? "border-red-500"
                    : "border-gray-300 focus:border-green-500"
                }`}
                placeholder="123456"
              />
              {otpError && (
                <div className="flex items-center gap-2 text-red-600 text-sm justify-center animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={16} />
                  <span>{otpError}</span>
                </div>
              )}
              <Button
                type="submit"
                className="text-white font-bold px-8 py-2 w-50 mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLoading}
              >
                {isLoading
                  ? t("patient.signup.verifying_otp")
                  : t("patient.signup.start_registration")}
              </Button>
            </form>
          </div>
        </div>
      </>
    );
  }
  if (waitingNumber) {
    return (
      <>
        <Script id="set-theme" strategy="beforeInteractive">
          {`try { localStorage.setItem("theme", "light"); } catch(e) {}`}
        </Script>
        <div
          className="container h-screen flex flex-col justify-center mx-auto p-4 text-center"
          dir={dir}
        >
          <h2 className="text-2xl font-bold mb-4">
            {t("patient.signup.your_waiting_number")}
          </h2>
          <div className="text-4xl font-bold text-green-600">
            {waitingNumber}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {" "}
      <Script id="set-theme" strategy="beforeInteractive">
        {`try { localStorage.setItem("theme", "light"); } catch(e) {}`}
      </Script>
      <div className="container mx-auto p-4" dir={dir}>
        <h1
          className={`text-2xl text-center my-3 font-bold mb-10 ${textAlign}`}
        >
          {t("patient.signup.title")}
        </h1>
        <form onSubmit={handelGenerateOTPSignup} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 gap-x-4">
            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.fullName")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <Input
                name="fullName"
                dir={dir}
                className={`${textAlign} ${
                  fieldErrors.fullName ? "border-red-500" : ""
                }`}
                value={formData.fullName}
                onChange={(e) => {
                  setFormData({ ...formData, fullName: e.target.value });
                  if (fieldErrors.fullName) {
                    const newErrors = { ...fieldErrors };
                    delete newErrors.fullName;
                    setFieldErrors(newErrors);
                  }
                }}
              />
              {fieldErrors.fullName && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.fullName}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.idType")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <Select
                name="idType"
                value={formData.idType}
                onValueChange={(value) => {
                  setFormData({ ...formData, idType: value });
                  if (fieldErrors.idType) {
                    const newErrors = { ...fieldErrors };
                    delete newErrors.idType;
                    setFieldErrors(newErrors);
                  }
                }}
              >
                <SelectTrigger
                  className={fieldErrors.idType ? "border-red-500" : ""}
                >
                  <SelectValue
                    placeholder={t("patient.signup.select_id_type")}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="مواطن">
                    {t("patient.signup.citizen")}
                  </SelectItem>
                  <SelectItem value="مقيم">
                    {t("patient.signup.resident")}
                  </SelectItem>
                  <SelectItem value="زائر">
                    {t("patient.signup.visitor")}
                  </SelectItem>
                  <SelectItem value="غير ذلك">
                    {t("patient.signup.other")}
                  </SelectItem>
                  <SelectItem value="شهادة ميلاد أو تبليغ الولادة">
                    {t("patient.signup.birth_certificate")}
                  </SelectItem>
                  <SelectItem value="مستفيد دولي">
                    {t("patient.signup.international_beneficiary")}
                  </SelectItem>
                </SelectContent>
              </Select>
              {fieldErrors.idType && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.idType}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.idNumber")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <Input
                name="idNumber"
                dir={dir}
                className={`${textAlign} ${
                  fieldErrors.idNumber ? "border-red-500" : ""
                }`}
                type="text"
                maxLength={10}
                value={formData.idNumber}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^a-zA-Z0-9]/g, ""); // Only allow alphanumeric
                  setFormData({ ...formData, idNumber: value });
                  if (fieldErrors.idNumber) {
                    const newErrors = { ...fieldErrors };
                    delete newErrors.idNumber;
                    setFieldErrors(newErrors);
                  }
                }}
                placeholder="1234567890"
              />
              {fieldErrors.idNumber && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.idNumber}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.phone")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <div
                className={`flex items-center gap-2 ${
                  dir === "rtl" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <span className="px-3 py-2 bg-gray-100 border border-gray-300 rounded text-gray-700 select-none">
                  +966
                </span>
                <Input
                  name="phone"
                  type="tel"
                  className={`${textAlign} flex-1 ${
                    fieldErrors.phone ? "border-red-500" : ""
                  }`}
                  dir="ltr"
                  placeholder={t("patient.login.phone_placeholder")}
                  maxLength={9}
                  value={formData.phone}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, ""); // Only allow digits
                    setFormData({ ...formData, phone: value });
                    if (fieldErrors.phone) {
                      const newErrors = { ...fieldErrors };
                      delete newErrors.phone;
                      setFieldErrors(newErrors);
                    }
                  }}
                />
              </div>
              {fieldErrors.phone && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.phone}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.birthDate")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <Input
                name="birthDate"
                type="date"
                dir={dir}
                className={`${textAlign} ${
                  fieldErrors.birthDate ? "border-red-500" : ""
                }`}
                value={
                  formData.birthDate ? formData.birthDate.split("T")[0] : ""
                }
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    birthDate: e.target.value
                      ? new Date(e.target.value).toISOString()
                      : "",
                  });
                  if (fieldErrors.birthDate) {
                    const newErrors = { ...fieldErrors };
                    delete newErrors.birthDate;
                    setFieldErrors(newErrors);
                  }
                }}
              />
              {fieldErrors.birthDate && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.birthDate}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.gender")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <Select
                name="gender"
                value={formData.gender}
                onValueChange={(value) => {
                  setFormData({ ...formData, gender: value });
                  if (fieldErrors.gender) {
                    const newErrors = { ...fieldErrors };
                    delete newErrors.gender;
                    setFieldErrors(newErrors);
                  }
                }}
              >
                <SelectTrigger
                  className={fieldErrors.gender ? "border-red-500" : ""}
                >
                  <SelectValue
                    placeholder={t("patient.signup.select_gender")}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">
                    {t("patient.signup.male")}
                  </SelectItem>
                  <SelectItem value="female">
                    {t("patient.signup.female")}
                  </SelectItem>
                </SelectContent>
              </Select>
              {fieldErrors.gender && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.gender}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.maritalStatus")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <Select
                name="maritalStatus"
                value={formData.maritalStatus}
                onValueChange={(value) => {
                  setFormData({ ...formData, maritalStatus: value });
                  if (fieldErrors.maritalStatus) {
                    const newErrors = { ...fieldErrors };
                    delete newErrors.maritalStatus;
                    setFieldErrors(newErrors);
                  }
                }}
              >
                <SelectTrigger
                  className={fieldErrors.maritalStatus ? "border-red-500" : ""}
                >
                  <SelectValue
                    placeholder={t("patient.signup.select_status")}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="single">
                    {t("patient.signup.single")}
                  </SelectItem>
                  <SelectItem value="married">
                    {t("patient.signup.married")}
                  </SelectItem>
                  <SelectItem value="divorced">
                    {t("patient.signup.divorced")}
                  </SelectItem>
                  <SelectItem value="widowed">
                    {t("patient.signup.widowed")}
                  </SelectItem>
                </SelectContent>
              </Select>
              {fieldErrors.maritalStatus && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.maritalStatus}</span>
                </div>
              )}
            </div>

            {/* Nationality Popover */}
            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.nationality")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <Popover
                open={nationalityPopoverOpen}
                onOpenChange={setNationalityPopoverOpen}
              >
                <PopoverTrigger asChild>
                  <Button
                    name="nationality"
                    variant="outline"
                    className={`w-full justify-start ${textAlign} ${
                      fieldErrors.nationality ? "border-red-500" : ""
                    }`}
                    onClick={() => {
                      if (fieldErrors.nationality) {
                        const newErrors = { ...fieldErrors };
                        delete newErrors.nationality;
                        setFieldErrors(newErrors);
                      }
                    }}
                  >
                    {formData.nationality ||
                      t("patient.signup.search_nationality")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-0" align="start">
                  <div className="p-2 border-b bg-gray-50">
                    <input
                      type="text"
                      autoFocus
                      placeholder={t(
                        "patient.signup.search_nationality_placeholder"
                      )}
                      className={`w-full p-2 border rounded ${textAlign} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                      dir={dir}
                      value={nationalitySearch}
                      onChange={(e) => setNationalitySearch(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                    />
                    {nationalitySearch && (
                      <p className={`text-xs text-gray-500 mt-1 ${textAlign}`}>
                        {t("patient.signup.results_count", {
                          count: filteredNationalities.length,
                        })}
                      </p>
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {filteredNationalities.length > 0 ? (
                      filteredNationalities.map((n) => (
                        <div
                          key={n.code}
                          className={`p-3 hover:bg-blue-50 cursor-pointer ${textAlign} transition-colors border-b last:border-b-0`}
                          onClick={() => {
                            setFormData({
                              ...formData,
                              nationality: n.natianality_ar,
                            });
                            setNationalityPopoverOpen(false);
                            setNationalitySearch("");
                            if (fieldErrors.nationality) {
                              const newErrors = { ...fieldErrors };
                              delete newErrors.nationality;
                              setFieldErrors(newErrors);
                            }
                          }}
                        >
                          <div className="font-medium">{n.natianality_ar}</div>
                          <div className="text-xs text-gray-500">
                            {n.nationality_en}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-gray-400 text-center">
                        {nationalitySearch
                          ? t("patient.signup.no_search_results", {
                              search: nationalitySearch,
                            })
                          : t("patient.signup.start_typing")}
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
              {fieldErrors.nationality && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.nationality}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.region")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <Popover open={openRegion} onOpenChange={setOpenRegion}>
                <PopoverTrigger asChild>
                  <Button
                    name="region"
                    variant="outline"
                    role="combobox"
                    aria-expanded={openRegion}
                    className={`w-full justify-between ${
                      fieldErrors.region ? "border-red-500" : ""
                    }`}
                  >
                    {formData.region
                      ? formData.region
                      : t("patient.signup.select_region")}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50 " />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0 h-[350px]  ">
                  <Command>
                    <CommandInput
                      placeholder={t("patient.signup.select_region")}
                      className={textAlign}
                    />
                    <CommandEmpty>
                      {t("patient.signup.region_not_found")}
                    </CommandEmpty>
                    <CommandGroup className="overflow-y-scroll">
                      {saudiRegions.map((region) => (
                        <CommandItem
                          key={region}
                          onSelect={() => {
                            setFormData((prev) => ({
                              ...prev,
                              region: region,
                              city: "", // Reset city when region changes
                            }));
                            setOpenRegion(false);
                            if (fieldErrors.region) {
                              const newErrors = { ...fieldErrors };
                              delete newErrors.region;
                              setFieldErrors(newErrors);
                            }
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              formData.region === region
                                ? "opacity-100"
                                : "opacity-0"
                            )}
                          />
                          {region}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
              {fieldErrors.region && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.region}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.city")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <Popover open={openCity} onOpenChange={setOpenCity}>
                <PopoverTrigger asChild>
                  <Button
                    name="city"
                    variant="outline"
                    role="combobox"
                    aria-expanded={openCity}
                    className={`w-full justify-between ${
                      fieldErrors.city ? "border-red-500" : ""
                    }`}
                    disabled={!formData.region}
                  >
                    {formData.city
                      ? formData.city
                      : t("patient.signup.select_city")}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full h-[350px] overflow-scroll p-0">
                  <Command>
                    <CommandInput
                      placeholder={t("patient.signup.select_city")}
                      className={textAlign}
                    />
                    <CommandEmpty>
                      {t("patient.signup.city_not_found")}
                    </CommandEmpty>
                    <CommandGroup className="overflow-y-scroll">
                      {cities.map((city) => (
                        <CommandItem
                          key={city}
                          onSelect={() => {
                            setFormData((prev) => ({
                              ...prev,
                              city: city,
                            }));
                            setOpenCity(false);
                            if (fieldErrors.city) {
                              const newErrors = { ...fieldErrors };
                              delete newErrors.city;
                              setFieldErrors(newErrors);
                            }
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              formData.city === city
                                ? "opacity-100"
                                : "opacity-0"
                            )}
                          />
                          {city}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
              {fieldErrors.city && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.city}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className={`block ${textAlign}`}>
                {t("patient.signup.district")}{" "}
                <span className="text-red-500">
                  {t("patient.signup.required")}
                </span>
              </label>
              <Input
                name="district"
                dir={dir}
                className={`${textAlign} ${
                  fieldErrors.district ? "border-red-500" : ""
                }`}
                value={formData.district}
                onChange={(e) => {
                  setFormData({ ...formData, district: e.target.value });
                  if (fieldErrors.district) {
                    const newErrors = { ...fieldErrors };
                    delete newErrors.district;
                    setFieldErrors(newErrors);
                  }
                }}
              />
              {fieldErrors.district && (
                <div className="flex items-center gap-1 text-red-600 text-sm animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.district}</span>
                </div>
              )}
            </div>
          </div>

          {generalError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
              <AlertCircle
                className="text-red-600 flex-shrink-0 mt-0.5"
                size={20}
              />
              <div className={`${textAlign} flex-1`}>
                <p className="text-red-800 font-medium">{generalError}</p>
                {Object.keys(fieldErrors).length > 0 && (
                  <p className="text-red-600 text-sm mt-1">
                    {t("patient.signup.review_fields")}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="text-center mt-6">
            <Button
              type="submit"
              className="text-white font-bold px-8 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isLoading}
            >
              {isLoading
                ? t("patient.signup.registering")
                : t("patient.signup.register")}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
