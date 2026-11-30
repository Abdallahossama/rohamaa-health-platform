import * as XLSX from "xlsx";

interface ExcelExportOptions {
  title: string;
  campaignName: string;
  reportType: "start" | "end";
  basicData: Array<[string, any]>;
  participants?: Array<{ role: string; task: string; need: number }>;
  programCosts?: Array<{
    item: string;
    quantity: number;
    unitCost: number;
    total: number;
    notes: string;
  }>;
  totalCost?: number;
  statistics?: Array<[string, number]>;
  additionalInfo?: Array<[string, any]>;
}

// Helper function to swap columns for RTL
const swapColumnsForRTL = (data: any[][]): any[][] => {
  return data.map((row) => {
    if (row.length === 2) {
      return [row[1], row[0]]; // Swap label and value
    }
    return row.reverse(); // Reverse for multi-column rows
  });
};

// Create basic information sheet
const createBasicInfoSheet = (options: ExcelExportOptions) => {
  const { title, campaignName, reportType, basicData } = options;

  const headerData = [
    [title],
    [],
    ["معلومات التقرير"],
    ["تقرير البداية", "نوع التقرير"],
    [campaignName, "اسم الحملة"],
    [new Date().toLocaleDateString("ar-SA"), "تاريخ التصدير"],
    [],
    ["البيانات الأساسية"],
  ];

  // Swap columns for RTL display
  const rtlBasicData = swapColumnsForRTL(basicData);

  const sheetData = [...headerData, ...rtlBasicData];

  return XLSX.utils.aoa_to_sheet(sheetData);
};

// Create participants sheet for start reports
const createParticipantsSheet = (
  participants: Array<{ role: string; task: string; need: number }>
) => {
  const headerData = [
    ["المشاركون في البرنامج"],
    [],
    ["الاحتياج", "المهمة", "الدور"], // RTL order
  ];

  const participantsData = participants.map((p) => [p.need, p.task, p.role]);

  const sheetData = [...headerData, ...participantsData];

  return XLSX.utils.aoa_to_sheet(sheetData);
};

// Create program costs sheet for start reports
const createProgramCostsSheet = (
  programCosts: Array<{
    item: string;
    quantity: number;
    unitCost: number;
    total: number;
    notes: string;
  }>,
  totalCost: number
) => {
  const headerData = [
    ["تكاليف البرنامج"],
    [],
    ["ملاحظات", "التكلفة الإجمالية", "تكلفة الوحدة", "العدد", "البيان"], // RTL order
  ];

  const costsData = programCosts.map((c) => [
    c.notes,
    c.total,
    c.unitCost,
    c.quantity,
    c.item,
  ]);

  const totalRow = ["", totalCost, "", "", "الإجمالي الكلي"];

  const sheetData = [...headerData, ...costsData, [], totalRow];

  return XLSX.utils.aoa_to_sheet(sheetData);
};

// Create statistics sheet for end reports
const createStatisticsSheet = (statistics: Array<[string, number]>) => {
  const headerData = [
    ["إحصائيات الحملة"],
    [],
    ["العدد", "البيان"], // RTL order
  ];

  const rtlStatistics = statistics.map(([label, value]) => [value, label]);

  const sheetData = [...headerData, ...rtlStatistics];

  return XLSX.utils.aoa_to_sheet(sheetData);
};

// Create additional info sheet
const createAdditionalInfoSheet = (additionalInfo: Array<[string, any]>) => {
  const headerData = [
    ["معلومات إضافية"],
    [],
    ["القيمة", "البيان"], // RTL order
  ];

  const rtlAdditionalInfo = swapColumnsForRTL(additionalInfo);

  const sheetData = [...headerData, ...rtlAdditionalInfo];

  return XLSX.utils.aoa_to_sheet(sheetData);
};

// Apply RTL styling to worksheet with dynamic column widths
const applyRTLStyling = (
  worksheet: XLSX.WorkSheet,
  range: string,
  sheetType?: string
) => {
  try {
    if (!worksheet["!cols"]) {
      worksheet["!cols"] = [];
    }

    // Set column widths based on sheet type - reduced for better fit
    const decodedRange = XLSX.utils.decode_range(range);
    for (let C = decodedRange.s.c; C <= decodedRange.e.c; C++) {
      if (!worksheet["!cols"][C]) {
        worksheet["!cols"][C] = {};
      }

      // Reduced widths for different sheet types
      let columnWidth = 28; // default width reduced from 35 to 28

      if (sheetType === "costs") {
        // For costs sheet, make numeric columns narrower and description wider
        if (C === 0)
          columnWidth = 35; // Item description - reduced from 45 to 35
        else if (C === 4) columnWidth = 30; // Notes - reduced from 40 to 30
        else columnWidth = 20; // Numbers - reduced from 25 to 20
      } else if (sheetType === "participants") {
        // For participants sheet
        if (C === 1)
          columnWidth = 40; // Task description - reduced from 50 to 40
        else columnWidth = 25; // reduced from 30 to 25
      } else if (sheetType === "basic") {
        // For basic info sheet
        if (C === 0) columnWidth = 40; // Labels - reduced from 50 to 40
        else columnWidth = 32; // Values - reduced from 40 to 32
      }

      worksheet["!cols"][C].wch = columnWidth;
    }

    // Apply RTL text direction to cells
    for (let R = decodedRange.s.r; R <= decodedRange.e.r; R++) {
      for (let C = decodedRange.s.c; C <= decodedRange.e.c; C++) {
        const cellAddress = XLSX.utils.encode_cell({ c: C, r: R });

        if (!worksheet[cellAddress]) continue;

        if (!worksheet[cellAddress].s) {
          worksheet[cellAddress].s = {};
        }

        // Set RTL alignment
        worksheet[cellAddress].s.alignment = {
          horizontal: "right",
          vertical: "center",
          readingOrder: 2, // RTL reading order
          wrapText: true,
        };

        // Style headers
        if (R === 0 || R === 2) {
          worksheet[cellAddress].s.font = {
            bold: true,
            sz: 14,
            color: { rgb: "FFFFFF" },
          };
          worksheet[cellAddress].s.fill = {
            fgColor: { rgb: R === 0 ? "D99800" : "35AB51" },
          };
        }
      }
    }
  } catch (error) {
    console.warn("Error applying RTL styling:", error);
  }
};

// Main export function
export const exportToExcel = (options: ExcelExportOptions): void => {
  try {
    const {
      title,
      campaignName,
      reportType,
      participants,
      programCosts,
      totalCost,
      statistics,
      additionalInfo,
    } = options;

    // Create workbook
    const workbook = XLSX.utils.book_new();

    // Set workbook properties
    workbook.Props = {
      Title: title,
      Subject: campaignName,
      Author: "جمعية رحماء الصحية",
      CreatedDate: new Date(),
    };

    // Create and add basic information sheet
    const basicSheet = createBasicInfoSheet(options);
    const basicRange = XLSX.utils.encode_range({
      s: { c: 0, r: 0 },
      e: { c: 1, r: 15 },
    });
    applyRTLStyling(basicSheet, basicRange, "basic");
    XLSX.utils.book_append_sheet(workbook, basicSheet, "البيانات الأساسية");

    // Add participants sheet for start reports
    if (reportType === "start" && participants && participants.length > 0) {
      const participantsSheet = createParticipantsSheet(participants);
      const participantsRange = XLSX.utils.encode_range({
        s: { c: 0, r: 0 },
        e: { c: 2, r: participants.length + 3 },
      });
      applyRTLStyling(participantsSheet, participantsRange, "participants");
      XLSX.utils.book_append_sheet(workbook, participantsSheet, "المشاركون");
    }

    // Add program costs sheet for start reports
    if (reportType === "start" && programCosts && programCosts.length > 0) {
      const costsSheet = createProgramCostsSheet(programCosts, totalCost || 0);
      const costsRange = XLSX.utils.encode_range({
        s: { c: 0, r: 0 },
        e: { c: 4, r: programCosts.length + 5 },
      });
      applyRTLStyling(costsSheet, costsRange, "costs");
      XLSX.utils.book_append_sheet(workbook, costsSheet, "التكاليف");
    }

    // Add statistics sheet for end reports
    if (reportType === "end" && statistics && statistics.length > 0) {
      const statsSheet = createStatisticsSheet(statistics);
      const statsRange = XLSX.utils.encode_range({
        s: { c: 0, r: 0 },
        e: { c: 1, r: statistics.length + 3 },
      });
      applyRTLStyling(statsSheet, statsRange);
      XLSX.utils.book_append_sheet(workbook, statsSheet, "الإحصائيات");
    }

    // Add additional info sheet if provided
    if (additionalInfo && additionalInfo.length > 0) {
      const additionalSheet = createAdditionalInfoSheet(additionalInfo);
      const additionalRange = XLSX.utils.encode_range({
        s: { c: 0, r: 0 },
        e: { c: 1, r: additionalInfo.length + 3 },
      });
      applyRTLStyling(additionalSheet, additionalRange);
      XLSX.utils.book_append_sheet(workbook, additionalSheet, "معلومات إضافية");
    }

    // Generate filename with proper Arabic support
    const date = new Date().toISOString().slice(0, 10);
    const filename = `${title.replace(/\s+/g, "-")}-${date}.xlsx`;

    // Export file
    XLSX.writeFile(workbook, filename);
  } catch (error) {
    console.error("Error exporting to Excel:", error);
    throw new Error("فشل في تصدير الملف");
  }
};
