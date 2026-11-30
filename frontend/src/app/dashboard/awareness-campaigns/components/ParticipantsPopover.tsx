import { useState, useEffect } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { fetchMembersByIds } from "@/api/campaignTeamMembers";

interface ParticipantsData {
  initiativeLeaders: string[];
  teamLeader: string[];
  supervisors: string[];
}

interface ParticipantsPopoverProps {
  participants: ParticipantsData;
}

export function ParticipantsPopover({
  participants,
}: ParticipantsPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [leaders, setLeaders] = useState<any[]>([]);
  const [teamLeads, setTeamLeads] = useState<any[]>([]);
  const [supervisors, setSupervisors] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      Promise.all([
        participants.initiativeLeaders.length > 0
          ? fetchMembersByIds(participants.initiativeLeaders)
          : Promise.resolve([]),
        participants.teamLeader.length > 0
          ? fetchMembersByIds(participants.teamLeader)
          : Promise.resolve([]),
        participants.supervisors.length > 0
          ? fetchMembersByIds(participants.supervisors)
          : Promise.resolve([]),
      ])
        .then(([leaders, teamLeads, supervisors]) => {
          setLeaders(leaders);
          setTeamLeads(teamLeads);
          setSupervisors(supervisors);
        })
        .finally(() => setLoading(false));
    } else {
      setLeaders([]);
      setTeamLeads([]);
      setSupervisors([]);
    }
  }, [isOpen, participants]);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant={"default"} className="font-bold">
          عرض
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64">
        <div className="text-right">
          <h4 className="font-semibold text-center mb-2">المشاركون</h4>
          {loading ? (
            <div className="text-center py-4">جاري التحميل...</div>
          ) : (
            <>
              <div>
                <div className="font-bold mb-1">:مسؤولي المبادرة</div>
                {leaders.length === 0 ? (
                  <div className="text-muted-foreground text-sm mb-2">
                    لا يوجد
                  </div>
                ) : (
                  leaders.map((m) => <div key={m._id}>{m.name}</div>)
                )}
              </div>
              <div>
                <div className="font-bold mb-1">:قائد الفريق</div>
                {teamLeads.length === 0 ? (
                  <div className="text-muted-foreground text-sm mb-2">
                    لا يوجد
                  </div>
                ) : (
                  teamLeads.map((m) => <div key={m._id}>{m.name}</div>)
                )}
              </div>
              <div>
                <div className="font-bold mb-1">:المشرفين</div>
                {supervisors.length === 0 ? (
                  <div className="text-muted-foreground text-sm mb-2">
                    لا يوجد
                  </div>
                ) : (
                  supervisors.map((m) => <div key={m._id}>{m.name}</div>)
                )}
              </div>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
