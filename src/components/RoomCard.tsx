import { Building2, Users, Lock } from "lucide-react";
import type { Room } from "../types";

interface Props {
  rooms: Room[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function RoomCard({ rooms, selectedId, onSelect }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {rooms.map((room) => {
        const isSelected = room.id === selectedId;
        const isBlocked = room.blocked;

        return (
          <button
            key={room.id}
            onClick={() => onSelect(room.id)}
            disabled={isBlocked}
            className={[
              "group relative overflow-hidden rounded-2xl p-4 text-left transition-all duration-200",
              "ring-1",
              isBlocked
                ? "cursor-not-allowed bg-slate-100 ring-slate-200 opacity-60"
                : isSelected
                ? "bg-slate-900 text-white ring-slate-900 shadow-lg shadow-slate-900/10"
                : "bg-white ring-slate-200 hover:ring-slate-300 hover:shadow-md",
            ].join(" ")}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className={`text-sm font-semibold ${isSelected ? "text-white" : "text-slate-900"}`}>
                  {room.name}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className={`flex items-center gap-1 ${isSelected ? "text-slate-300" : "text-slate-500"}`}>
                    <Building2 className="h-3.5 w-3.5" />
                    {room.building}
                  </span>
                  <span className={`flex items-center gap-1 ${isSelected ? "text-slate-300" : "text-slate-500"}`}>
                    <Users className="h-3.5 w-3.5" />
                    {room.capacity}
                  </span>
                </div>
              </div>

              {isBlocked && (
                <span className="flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                  <Lock className="h-3 w-3" />
                  Blocked
                </span>
              )}
              {!isBlocked && isSelected && (
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Selected
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
