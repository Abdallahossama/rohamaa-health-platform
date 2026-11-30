"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  IconUsers,
  IconCalendarEvent,
  IconHeartbeat,
  IconChartBar,
  IconUsersGroup,
  IconCalendar,
  IconMapPin,
  IconStethoscope,
  IconActivity,
  IconClock,
  IconTrendingUp,
  IconCircleCheck,
  IconBan,
  IconLoader,
  IconArrowLeft,
} from "@tabler/icons-react";
import {
  getOverallStatistics,
  getCampaignInsights,
  getHealthAnalytics,
  type OverallStatistics,
  type CampaignInsights,
  type HealthAnalytics,
} from "@/api/statistics";
import {
  fetchActiveCampaignsWithCounts,
  type ActiveCampaignWithCount,
} from "@/api/awareness-campaigns";
import {
  getCampaignAnalytics,
  type CampaignAnalytics,
} from "@/api/patientCampaign";
import { toast } from "sonner";
import { useAuthContext } from "@/context/AuthContext";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";

// Chart components
import { GlowingBarChart } from "@/components/charts/GlowingBarChart";
import { GradientAreaChart } from "@/components/charts/GradientAreaChart";
import { ChartConfig } from "@/components/ui/chart";

// Chart color themes
const COLORS = {
  primary: ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8"],
  health: [
    "#EF4444",
    "#F59E0B",
    "#10B981",
    "#3B82F6",
    "#8B5CF6",
    "#EC4899",
    "#06B6D4",
  ],
  status: ["#22C55E", "#3B82F6", "#F59E0B", "#EF4444"],
};

// Chart configurations for EvilCharts
const campaignChartConfig: ChartConfig = {
  active: {
    label: "قيد التنفيذ",
    color: "#10B981", // Emerald green
  },
  completed: {
    label: "مكتملة",
    color: "#3B82F6", // Bright blue
  },
  cancelled: {
    label: "ملغية",
    color: "#EF4444", // Red
  },
};

const healthChartConfig: ChartConfig = {
  pressure: {
    label: "ضغط الدم",
    color: "#EF4444", // Bright red
  },
  diabetes: {
    label: "السكري",
    color: "#F59E0B", // Amber/Orange
  },
  obesity: {
    label: "السمنة",
    color: "#10B981", // Emerald green
  },
  none: {
    label: "لا يوجد",
    color: "#3B82F6", // Bright blue
  },
  other: {
    label: "أخرى",
    color: "#8B5CF6", // Purple
  },
  anemia: {
    label: "الأنيميا",
    color: "#EC4899", // Pink
  },
  asthma: {
    label: "الربو",
    color: "#06B6D4", // Cyan
  },
};

const rolesChartConfig: ChartConfig = {
  admin: {
    label: "مدير",
    color: "#8B5CF6", // Purple
  },
  doctor: {
    label: "طبيب",
    color: "#10B981", // Emerald green
  },
  receptionist: {
    label: "موظف استقبال",
    color: "#F59E0B", // Amber/Orange
  },
};

// Loading component
const LoadingCard = ({ title }: { title: string }) => (
  <Card>
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        <IconLoader className="animate-spin h-5 w-5" />
        {title}
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="h-48 flex items-center justify-center">
        <div className="text-gray-500">جاري التحميل...</div>
      </div>
    </CardContent>
  </Card>
);

// Metric card component
const MetricCard = ({
  title,
  value,
  icon: Icon,
  description,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  description?: string;
}) => (
  <Card className="border shadow-sm hover:shadow-md transition-shadow duration-200">
    <CardContent className="p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="p-2.5 rounded-xl bg-muted">
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </div>
      <div className="text-right space-y-0.5">
        <div className="text-2xl font-bold tracking-tight">
          {typeof value === "number" ? value.toLocaleString("en-US") : value}
        </div>
        <div className="text-sm font-medium text-foreground">{title}</div>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
    </CardContent>
  </Card>
);

export default function StatisticsPage() {
  const { user } = useAuthContext();
  const router = useRouter();
  const [overallStats, setOverallStats] = useState<OverallStatistics | null>(
    null
  );
  const [campaignInsights, setCampaignInsights] =
    useState<CampaignInsights | null>(null);
  const [healthAnalytics, setHealthAnalytics] =
    useState<HealthAnalytics | null>(null);
  const [activeCampaigns, setActiveCampaigns] = useState<
    ActiveCampaignWithCount[]
  >([]);
  const [campaignAnalyticsMap, setCampaignAnalyticsMap] = useState<
    Record<string, CampaignAnalytics>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStatistics = async () => {
      try {
        setLoading(true);
        const [overallData, campaignData, healthData] = await Promise.all([
          getOverallStatistics(),
          getCampaignInsights(),
          getHealthAnalytics(),
        ]);

        setOverallStats(overallData);
        setCampaignInsights(campaignData);
        setHealthAnalytics(healthData);
      } catch (err) {
        console.error("Error fetching statistics:", err);
        setError("فشل في تحميل الإحصائيات");
        toast.error("فشل في تحميل الإحصائيات");
      } finally {
        setLoading(false);
      }
    };

    fetchStatistics();
  }, []);

  useEffect(() => {
    fetchActiveCampaignsWithCounts()
      .then(setActiveCampaigns)
      .catch(() => setActiveCampaigns([]));
  }, []);

  useEffect(() => {
    if (activeCampaigns.length === 0) return;
    activeCampaigns.forEach(async (c) => {
      try {
        const data = await getCampaignAnalytics(c._id);
        setCampaignAnalyticsMap((prev) => ({ ...prev, [c._id]: data }));
      } catch {}
    });
  }, [activeCampaigns]);

  if (loading) {
    return (
      <>
        <SiteHeader title="إحصائيات لوحة التحكم" />
        <div
          className="flex flex-col items-center justify-center min-h-[60vh]"
          dir="rtl"
        >
          <div className="ecg-loader-container">
            <div className="ecg-loader">
              <svg viewBox="0 0 120 30" width="240" height="60">
                <polyline
                  className="ecg-polyline"
                  fill="none"
                  strokeWidth="3"
                  points="0,15 10,15 15,25 25,5 35,25 45,15 55,15 65,15 75,25 85,5 95,25 105,15 120,15"
                />
              </svg>
            </div>
          </div>
          <div className="mt-4 text-lg font-semibold tracking-wide">
            جاري تحميل الإحصائيات...
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <SiteHeader title="إحصائيات لوحة التحكم" />
        <div
          className="flex flex-col items-center justify-center min-h-[60vh]"
          dir="rtl"
        >
          <div className="text-red-500 text-center">
            <IconBan className="h-16 w-16 mx-auto mb-4" />
            <p className="text-lg font-semibold">{error}</p>
          </div>
        </div>
      </>
    );
  }

  // Transform data for charts
  const campaignStatusData = overallStats?.distributions.campaignsByStatus
    ? Object.entries(overallStats.distributions.campaignsByStatus).map(
        ([status, count]) => ({
          name: status,
          value: count,
        })
      )
    : [];

  const userRoleData = overallStats?.distributions.usersByRole
    ? Object.entries(overallStats.distributions.usersByRole).map(
        ([role, count]) => ({
          name:
            role === "admin"
              ? "مدير"
              : role === "doctor"
              ? "طبيب"
              : "موظف استقبال",
          value: count,
        })
      )
    : [];

  const healthConditionsData = healthAnalytics?.conditionDistribution
    ? healthAnalytics.conditionDistribution.map((condition) => {
        const arabicConditions: Record<string, string> = {
          pressure: "ضغط ",
          diabetes: "السكري",
          obesity: "السمنة",
          anemia: "الأنيميا",
          asthma: "الربو",
          other: "أخرى",
          none: "لا يوجد",
        };
        return {
          name: arabicConditions[condition._id] || condition._id,
          value: condition.count,
        };
      })
    : [];

  // Prepare pie data with colors and a custom label renderer
  const pieData = campaignStatusData.map((item, index) => ({
    ...item,
    color: COLORS.status[index % COLORS.status.length],
  }));

  const RADIAN = Math.PI / 180;
  const renderCustomizedLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    percent,
    index,
  }: any) => {
    // push label further outside the slice to avoid overlap
    const extraDistance = 60;
    const radius = outerRadius + extraDistance;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    const textAnchor = x > cx ? "start" : "end";
    const percentText = `${Math.round(percent * 100)}%`;
    const name = pieData[index]?.name || "";

    return (
      <text
        x={x}
        y={y}
        // use a muted gray instead of pure black to reduce contrast
        fill="#4B5563"
        textAnchor={textAnchor}
        dominantBaseline="central"
        style={{ fontSize: 13, fontWeight: 500 }}
      >
        {`${name} ${percentText}`}
      </text>
    );
  };

  return (
    <>
      <SiteHeader title="إحصائيات لوحة التحكم" />

      <div className="container mx-auto px-6 py-8 space-y-12 rtl" dir="rtl">

        {/* ── Welcome banner ── */}
        <div className="flex items-end justify-between border-b pb-6">
          <div className="space-y-2">
            <p className="text-md font-bold text-primary uppercase tracking-widest">
              الصفحة الرئيسية للإدارة
            </p>
            <h1 className="text-2xl font-bold tracking-tight">
              مرحباً{user?.name ? `، ${user.name}` : ""}
            </h1>
            <p className="text-sm text-muted-foreground">
              {new Date().toLocaleDateString("ar-SA", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
        </div>

        {/* ── Section: Overview Metrics ── */}
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="h-10 w-1 rounded-full bg-gradient-to-b from-primary to-primary/30 shrink-0" />
            <div>
              <h2 className="text-xl font-bold tracking-tight">نظرة عامة</h2>
              <p className="text-sm text-muted-foreground mt-0.5">ملخص شامل لأداء المنظومة الصحية</p>
            </div>
          </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <MetricCard
            title="إجمالي المستخدمين"
            value={overallStats?.overview.totalUsers || 0}
            icon={IconUsers}
            description="المستخدمين المسجلين في النظام"
          />
          <MetricCard
            title="إجمالي الحملات"
            value={overallStats?.overview.totalCampaigns || 0}
            icon={IconCalendarEvent}
            description="جميع الحملات المسجلة"
          />
          <MetricCard
            title="إجمالي المرضى"
            value={overallStats?.overview.totalPatients || 0}
            icon={IconHeartbeat}
            description="المرضى المسجلين"
          />
          <MetricCard
            title="زيارات المرضى"
            value={overallStats?.overview.totalPatientCampaigns || 0}
            icon={IconStethoscope}
            description="إجمالي زيارات الحملات"
          />
        </div>

        {/* Campaign Status and Activity */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5">
          <MetricCard
            title="الحملات النشطة"
            value={overallStats?.overview.activeCampaigns || 0}
            icon={IconActivity}
            description="قيد التنفيذ حالياً"
          />
          <MetricCard
            title="الحملات المكتملة"
            value={overallStats?.overview.completedCampaigns || 0}
            icon={IconCircleCheck}
            description="تمت بنجاح"
          />
          <MetricCard
            title="النشاط الأخير (30 يوم)"
            value={overallStats?.overview.recentPatientCampaigns || 0}
            icon={IconClock}
            description="زيارات مرضى جديدة"
          />
        </div>

        </div>{/* end نظرة عامة section */}

        {/* ── Section: Live Active Campaigns ── */}
        {activeCampaigns.length > 0 && (
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-1 rounded-full bg-gradient-to-b from-emerald-500 to-emerald-500/20 shrink-0" />
              <div>
                <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
                  الحملات الجارية
                  <span className="relative inline-flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                </h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  الحملات النشطة حالياً وتقدم استقبال المرضى
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {activeCampaigns.map((campaign) => {
                const hasTarget =
                  campaign.expectedPatients !== null &&
                  campaign.expectedPatients > 0;
                const progress = hasTarget
                  ? Math.min(
                      (campaign.currentPatients /
                        campaign.expectedPatients!) *
                        100,
                      100
                    )
                  : null;
                const analytics = campaignAnalyticsMap[campaign._id];
                const arabicDiseaseMap: Record<string, string> = {
                  pressure: "ضغط الدم",
                  diabetes: "السكري",
                  obesity: "السمنة",
                  anemia: "الأنيميا",
                  asthma: "الربو",
                  other: "أخرى",
                  none: "لا يوجد",
                };

                return (
                  <HoverCard key={campaign._id} openDelay={200} closeDelay={100}>
                    <HoverCardTrigger asChild>
                      <div
                        className="border rounded-xl p-5 bg-card shadow-sm hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-700 transition-all duration-200 cursor-pointer"
                        onClick={() =>
                          router.push(
                            `/dashboard/statistics/campaign/${campaign._id}`
                          )
                        }
                      >
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="relative inline-flex shrink-0 h-2.5 w-2.5 mt-0.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                            </span>
                            <div className="text-right min-w-0">
                              <p className="font-semibold truncate">
                                {campaign.campaignName}
                                {campaign.campaignRepetitionCount &&
                                  campaign.campaignRepetitionCount > 1 && (
                                    <span className="text-xs text-muted-foreground mr-1">
                                      (#{campaign.campaignRepetitionCount})
                                    </span>
                                  )}
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {campaign.executionLocation}
                                {campaign.city ? ` — ${campaign.city}` : ""}
                              </p>
                            </div>
                          </div>
                          <div className="text-left shrink-0">
                            <span className="text-xs bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-medium">
                              قيد التنفيذ
                            </span>
                            {campaign.date && (
                              <p className="text-xs text-muted-foreground mt-1 text-right">
                                {campaign.date}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">
                              {hasTarget ? (
                                <span>
                                  <span className="font-semibold text-foreground">
                                    {campaign.currentPatients.toLocaleString(
                                      "en-US"
                                    )}
                                  </span>
                                  {" / "}
                                  {campaign.expectedPatients!.toLocaleString(
                                    "en-US"
                                  )}{" "}
                                  مريض
                                </span>
                              ) : (
                                <span>
                                  <span className="font-semibold text-foreground">
                                    {campaign.currentPatients.toLocaleString(
                                      "en-US"
                                    )}
                                  </span>{" "}
                                  مريض — بدون هدف محدد
                                </span>
                              )}
                            </span>
                            {progress !== null && (
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400 text-xs">
                                {Math.round(progress)}%
                              </span>
                            )}
                          </div>

                          {hasTarget && (
                            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-700"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          )}
                        </div>

                        <p className="text-xs text-muted-foreground mt-3 text-left">
                          انقر لعرض التفاصيل الكاملة ←
                        </p>
                      </div>
                    </HoverCardTrigger>

                    <HoverCardContent
                      dir="rtl"
                      className="w-80 p-4"
                      side="top"
                      align="center"
                    >
                      <div className="space-y-3">
                        {/* Header */}
                        <div className="flex items-start gap-2">
                          <span className="relative inline-flex shrink-0 h-2.5 w-2.5 mt-1">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                          </span>
                          <div>
                            <p className="font-semibold text-sm leading-tight">
                              {campaign.campaignName}
                              {campaign.campaignRepetitionCount &&
                                campaign.campaignRepetitionCount > 1 && (
                                  <span className="text-xs bg-primary text-primary-foreground px-1 rounded-full mr-1">
                                    #{campaign.campaignRepetitionCount}
                                  </span>
                                )}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {campaign.executionLocation}
                              {campaign.city ? ` — ${campaign.city}` : ""}
                            </p>
                          </div>
                        </div>

                        {/* Patient count */}
                        <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                          <span className="text-xs text-muted-foreground">المرضى المسجلون</span>
                          <span className="font-bold text-sm">
                            {campaign.currentPatients.toLocaleString("en-US")}
                            {hasTarget && (
                              <span className="text-muted-foreground font-normal">
                                {" "}/ {campaign.expectedPatients!.toLocaleString("en-US")}
                              </span>
                            )}
                          </span>
                        </div>

                        {/* Disease breakdown */}
                        {analytics && analytics.diseaseStatistics && analytics.diseaseStatistics.length > 0 ? (
                          <div className="space-y-1.5">
                            <p className="text-xs font-medium text-muted-foreground">توزيع الحالات الصحية</p>
                            <div className="flex flex-wrap gap-1.5">
                              {analytics.diseaseStatistics.slice(0, 5).map((d) => (
                                <span
                                  key={d.id}
                                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                    d.diseaseType === "none"
                                      ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                                      : "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300"
                                  }`}
                                >
                                  {arabicDiseaseMap[d.diseaseType] || d.diseaseType}: {d.totalCases}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground italic">
                            {analytics ? "لا توجد بيانات صحية بعد" : "جاري تحميل البيانات..."}
                          </p>
                        )}

                        {/* Date */}
                        {campaign.date && (
                          <p className="text-xs text-muted-foreground border-t pt-2 flex items-center gap-1.5">
                            <IconCalendar size={12} className="shrink-0" />
                            {campaign.date}
                          </p>
                        )}

                        <p className="text-xs text-primary font-medium text-left pt-1">
                          انقر للاطلاع على التفاصيل الكاملة ←
                        </p>
                      </div>
                    </HoverCardContent>
                  </HoverCard>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Section divider ── */}
        <div className="flex items-center gap-4">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
          <div className="flex gap-1.5 shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-primary/40" />
            <span className="h-1.5 w-4 rounded-full bg-primary/60" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary/40" />
          </div>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent via-border to-transparent" />
        </div>

        {/* ── Section: Charts ── */}
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="h-10 w-1 rounded-full bg-gradient-to-b from-primary/60 to-primary/10 shrink-0" />
            <div>
              <h2 className="text-xl font-bold tracking-tight">تحليلات وتوزيعات</h2>
              <p className="text-sm text-muted-foreground mt-0.5">رسوم بيانية تفصيلية لتوزيع البيانات واتجاهاتها</p>
            </div>
          </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 rtl">
          {/* Campaign Status Distribution - PieChart with outside labels */}
          <div className="bg-card border rounded-lg p-4 shadow-sm">
            <h3 className="text-right font-semibold mb-2">
              توزيع حالات الحملات
            </h3>
            <p className="text-sm text-muted-foreground text-right mb-4">
              إحصائيات حالات الحملات المختلفة
            </p>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={100} /* give more room for labels */
                  paddingAngle={12} /* increased gap between slices */
                  labelLine={true} /* show connector lines to labels */
                  label={renderCustomizedLabel}
                  isAnimationActive={true}
                >
                  {pieData.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* User Roles Distribution - EvilCharts */}
          <GlowingBarChart
            data={userRoleData}
            title="توزيع أدوار المستخدمين"
            description="إحصائيات أنواع المستخدمين"
            config={rolesChartConfig}
          />

          {/* Monthly Campaign Trends */}
          <GradientAreaChart
            data={(overallStats?.trends.monthlyCampaigns ?? []).map((item) => {
              const [year, month] = item.month.split("-");
              const arabicMonths = [
                "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
                "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
              ];
              const label = `1 ${arabicMonths[parseInt(month, 10) - 1]} ${year}`;
              return { name: label, value: item.count };
            })}
            title="اتجاهات الحملات الشهرية"
            description="عدد الحملات على مدار الأشهر الماضية"
            config={{
              trends: {
                label: "الحملات",
                color: "hsl(var(--chart-1))",
              },
            }}
          />

          {/* Health Conditions */}
          <GlowingBarChart
            data={healthConditionsData}
            title="توزيع الحالات الصحية"
            description="إحصائيات الحالات الصحية المشخصة"
            config={healthChartConfig}
          />
        </div>
        </div>{/* end تحليلات وتوزيعات section */}
      </div>
    </>
  );
}
