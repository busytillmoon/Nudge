import { useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";
import { campaignSchema } from "@/features/campaign/schema";
import { PlusIcon, TargetIcon } from "@/components/icons";
import { TasksFieldItem } from "./task-field-item";

function TasksFormField() {
  const form = useFormContext<z.infer<typeof campaignSchema>>();

  const tasks = useWatch({
    control: form.control,
    name: "tasks",
  })

  return (
    <div className="pt-2 border-t border-light-quaternary/20">
      <h3 className="text-sm font-semibold mb-3 text-light-primary flex items-center gap-2">
        <TargetIcon className="w-3.5 h-3.5 text-red" />
        Quest Tasks
      </h3>

      <ul>
        {tasks.map((task, index) => (
          <TasksFieldItem key={index} task={task} />
        ))}
      </ul>

      {/* Add Task Button */}
      <div className="mt-3">
        <button
          className="w-full border-2 border-dashed border-light-quaternary/40 hover:border-red hover:bg-red/5 text-light-secondary hover:text-red font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-2 group  py-2.5 px-3 md:py-2.5 md:px-4"
          type="button"
          onClick={() => {
            // setEditingTaskIndex(null);
            // setIsModalOpen(true);
          }}
        >
          <div className="p-1 rounded-md bg-red/10 group-hover:bg-red/20 transition-colors">
            <PlusIcon className="w-3.5 h-3.5 md:w-4 md:h-4 text-red" />
          </div>

          <span className="text-sm">Add Task</span>
        </button>
      </div>
    </div>
  )
}


export { TasksFormField }
