import React from "react";
import MultiSelect, { Person } from "./PersonMultiSelect";

interface TeamLeadersSectionProps {
    title: string;
    items: Person[];
    selectedItems: string[];
    onSelectionChange: (ids: string[]) => void;
    onAdd: () => void;
    onEdit: (id: string) => void;
    onDelete: (id: string) => void;
  }

export default function TeamLeadersSection({
  title,
  items,
  selectedItems,
  onSelectionChange,
  onAdd,
  onEdit,
  onDelete,
}: TeamLeadersSectionProps) {
  return (
    <MultiSelect
      title={title}
      items={items}
      selectedItems={selectedItems}
      onSelectionChange={onSelectionChange}
      onAdd={onAdd}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );
}
