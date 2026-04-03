"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Save, Plus, ChevronDown } from "@/components/icons";

interface Segment {
  id: string;
  name: string;
}

interface SegmentBarProps {
  segments?: Segment[];
  selectedSegmentId?: string;
  onSegmentSelect?: (segmentId: string) => void;
  onSaveSegment?: (name: string) => void;
  className?: string;
}

export function SegmentBar({
  segments = [],
  selectedSegmentId,
  onSegmentSelect,
  onSaveSegment,
  className,
}: SegmentBarProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [segmentName, setSegmentName] = useState("");

  const handleSave = () => {
    if (!segmentName.trim() || !onSaveSegment) return;
    onSaveSegment(segmentName.trim());
    setSegmentName("");
    setIsSaving(false);
  };

  return (
    <div
      className={cn(
        "flex items-center gap-2",
        className
      )}
    >
      {isSaving ? (
        <div className="flex items-center gap-2 flex-1">
          <Input
            placeholder="Segment name..."
            value={segmentName}
            onChange={(e) => setSegmentName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
              if (e.key === "Escape") {
                setIsSaving(false);
                setSegmentName("");
              }
            }}
            className="flex-1 bg-secondary-bg border-[0.5px] border-neutral-border rounded-xl"
            autoFocus
          />
          <Button
            
            onClick={handleSave}
            disabled={!segmentName.trim()}
            className="bg-primary-card border-[0.5px] border-primary-border rounded-xl"
          >
            <Save className="w-3 h-3" />
          </Button>
          <Button
            variant="ghost"
            
            onClick={() => {
              setIsSaving(false);
              setSegmentName("");
            }}
            className="rounded-xl"
          >
            Cancel
          </Button>
        </div>
      ) : (
        <>
          <Select
            value={selectedSegmentId || "none"}
            onValueChange={(value) => {
              if (value !== "none" && onSegmentSelect) {
                onSegmentSelect(value);
              } else if (value === "none" && onSegmentSelect) {
                onSegmentSelect("");
              }
            }}
          >
            <SelectTrigger className="w-auto min-w-[180px] bg-primary-card border-[0.5px] border-primary-border rounded-xl text-primary-text hover:bg-secondary-bg">
              <SelectValue placeholder="No segment selected" />
              <ChevronDown className="ml-2 h-4 w-4 opacity-50" />
            </SelectTrigger>
            <SelectContent className="bg-primary-card border-[0.5px] border-primary-border">
              <SelectItem value="none">No segment selected</SelectItem>
              {segments.map((segment) => (
                <SelectItem key={segment.id} value={segment.id}>
                  {segment.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            
            onClick={() => setIsSaving(true)}
            disabled={!onSaveSegment}
            className="bg-primary-card border-[0.5px] border-primary-border rounded-xl text-primary-text hover:bg-secondary-bg"
          >
            <Plus className="w-3 h-3 mr-1" />
            Save Segment
          </Button>
        </>
      )}
    </div>
  );
}

