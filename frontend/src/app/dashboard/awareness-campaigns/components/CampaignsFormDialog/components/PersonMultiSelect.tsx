"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  IconPlus,
  IconSearch,
  IconEdit,
  IconTrash,
  IconChevronDown,
} from "@tabler/icons-react";
import * as React from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface Person {
  _id: string;
  name: string;
}

export interface MultiSelectProps {
  title: string;
  items: Person[];
  selectedItems: string[];
  onSelectionChange: (selectedIds: string[]) => void;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function PersonMultiSelect({
  title,
  items,
  selectedItems,
  onSelectionChange,
  onAdd,
  onEdit,
  onDelete,
}: MultiSelectProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [isOpen, setIsOpen] = React.useState(false);

  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col sm:flex-row items-start gap-2 sm:gap-4">
      <Label className="w-full sm:w-1/4 text-right mt-2">{title}</Label>
      <div className="w-full sm:w-3/4 relative">
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={isOpen}
              className="w-full justify-between"
            >
              {selectedItems.length > 0
                ? `تم اختيار ${selectedItems.length}`
                : "اختر..."}
              <IconChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-full p-0 z-50"
            align="start"
            side="bottom"
          >
            <div className="flex items-center gap-2 p-2 border-b">
              <div className="relative flex-1">
                <Input
                  placeholder="بحث..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
                <IconSearch className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              </div>
              <Button size="sm" variant="outline" onClick={onAdd}>
                <IconPlus size={16} />
              </Button>
            </div>
            <ScrollArea className="h-[200px] overflow-y-auto">
              <div className="p-2 space-y-2">
                {filteredItems.map((item, idx) => (
                  <div
                    dir="rtl"
                    key={item._id || idx}
                    className="flex items-center justify-between p-2 hover:bg-muted rounded-md"
                  >
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={item._id}
                        checked={selectedItems.includes(item._id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            onSelectionChange([...selectedItems, item._id]);
                          } else {
                            onSelectionChange(
                              selectedItems.filter((id) => id !== item._id)
                            );
                          }
                        }}
                      />
                      <label htmlFor={item._id} className="text-sm">
                        {item.name}
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(item._id)}
                      >
                        <IconTrash className="text-red-500" size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(item._id)}
                      >
                        <IconEdit className="text-blue-500" size={16} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
