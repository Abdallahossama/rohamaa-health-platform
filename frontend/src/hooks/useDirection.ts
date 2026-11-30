import { useTranslation } from "react-i18next";

export function useDirection() {
  const { i18n } = useTranslation();
  const isRTL = i18n.dir() === "rtl";
  
  return {
    dir: i18n.dir(),
    isRTL,
    isLTR: !isRTL,
    textAlign: isRTL ? "text-right" : "text-left",
    floatStart: isRTL ? "float-right" : "float-left",
    floatEnd: isRTL ? "float-left" : "float-right",
    marginStart: (value: string) => isRTL ? `mr-${value}` : `ml-${value}`,
    marginEnd: (value: string) => isRTL ? `ml-${value}` : `mr-${value}`,
    paddingStart: (value: string) => isRTL ? `pr-${value}` : `pl-${value}`,
    paddingEnd: (value: string) => isRTL ? `pl-${value}` : `pr-${value}`,
  };
}

