import React from "react";
import MultiSelect, { Person } from "./PersonMultiSelect";

interface SupervisorsSectionProps {
  title: string;
  items: Person[];
  selectedItems: string[];
  onSelectionChange: (ids: string[]) => void;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function SupervisorsSection({
  title,
  items,
  selectedItems,
  onSelectionChange,
  onAdd,
  onEdit,
  onDelete,
}: SupervisorsSectionProps) {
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
