import React from "react";
import MultiSelect, { Person } from "./PersonMultiSelect";

interface InitiativeLeadersSectionProps {
  title: string;
  items: Person[];
  selectedItems: string[];
  onSelectionChange: (ids: string[]) => void;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function InitiativeLeadersSection({
  title,
  items,
  selectedItems,
  onSelectionChange,
  onAdd,
  onEdit,
  onDelete,
}: InitiativeLeadersSectionProps) {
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
