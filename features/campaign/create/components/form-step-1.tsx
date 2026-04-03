import { AddTaskModal } from "@/features/campaign/create/components/add-task-modal";
import { DateTimeRangePicker } from "@/components/ui/datetime-range-picker";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { isDateLessThan } from "@/lib/date.utils";
import { PlusIcon, TargetIcon } from "@/components/icons";
import { useSearchParams } from "next/navigation";
import { useWatch } from "react-hook-form";
import { ERROR_BRIEF_INVALID_TASKS, validateTask } from "../../domain";
import { TaskFieldItem } from "./task-field-item";
import { useCampaignForm } from "./form";
import { cn } from "@/lib/utils";

const isEndDateValid = (
  startDate: string | undefined,
  endDate: string | undefined
): boolean => {
  if (!startDate || !endDate) return true;

  return isDateLessThan(startDate, endDate);
};

// todo
const Card = ({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={`rounded-lg bg-secondary-bg border border-subtle-border p-4  md:p-6 ${className}`}
  >
    {children}
  </div>
);

type Props = {
  isModalOpen: boolean;
  setIsModalOpen: (value: boolean) => void;
  setEditingTaskIndex: (value: number | null) => void;
  editingTaskIndex: number | null;
};

function Step1({
  isModalOpen,
  setIsModalOpen,
  editingTaskIndex,
  setEditingTaskIndex,
}: Props) {
  const { isUpdateAction, hasCampaignStarted, isTempDisabled, form } =
    useCampaignForm();
  const searchParams = useSearchParams();
  const shouldPrefillCreatorHandle = searchParams.get("fromList") === "1";

  const { reward_system } = useWatch({ control: form.control });

  const [start_date, end_date, tasks] = useWatch({
    name: ["start_date", "end_date", "tasks"],
    control: form.control,
  });

  const invalidTasks = (tasks ?? []).filter((task) => !validateTask(task));

  const handleAddTask = (task: any) => {
    const currentTasks = form.getValues("tasks") || [];
    form.setValue("tasks", [...currentTasks, task]);
  };

  const handleEditTask = (task: any, taskIndex: number) => {
    const currentTasks = form.getValues("tasks") || [];
    const updatedTasks = [...currentTasks];
    updatedTasks[taskIndex] = task;
    form.setValue("tasks", updatedTasks);
    setEditingTaskIndex(null);
  };

  const handleRemoveTask = (taskIndex: number) => {
    const currentTasks = form.getValues("tasks") || [];
    form.setValue(
      "tasks",
      currentTasks.filter((_, i) => i !== taskIndex)
    );
  };

  return (
    <>
      <div className="space-y-8 animate-in fade-in-0 duration-500">
        <AddTaskModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingTaskIndex(null);
          }}
          onAddTask={handleAddTask}
          defaultHandle={
            shouldPrefillCreatorHandle ? form.watch("creator_x_handle") || "" : ""
          }
          editingTask={
            editingTaskIndex !== null
              ? form.watch("tasks")?.[editingTaskIndex]
              : undefined
          }
          editingTaskIndex={editingTaskIndex ?? undefined}
          onEditTask={handleEditTask}
        />

        <Card className="p-5 bg-gradient-to-br from-primary-bg via-primary-bg to-surface-secondary-bg border-subtle-border">
          <div className="space-y-4">
            {/* Quest Title and Duration - Same Row */}
            <div className={`grid gap-4 grid-cols-1 md:grid-cols-2`}>
              {/* Quest Title */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-secondary-text text-sm font-medium">
                      Campaign Title
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          placeholder="e.g., Help us reach 10K followers"
                          {...field}
                          maxLength={100}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                            }
                          }}
                          className="text-sm h-10 bg-surface-secondary-bg border-subtle-border focus:border-red transition-all placeholder:text-tertiary-text"
                        />
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-tertiary-text">
                          {field.value?.length || 0}/100
                        </div>
                      </div>
                    </FormControl>

                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Duration */}
              <div>
                <FormLabel className="text-secondary-text text-sm font-medium mb-3 block">
                  Duration
                </FormLabel>
                <DateTimeRangePicker
                  start={start_date}
                  end={end_date}
                  onStartChange={(value) => {
                    if (isUpdateAction && hasCampaignStarted) {
                      return;
                    }
                    form.setValue("start_date", value);
                    form.trigger("end_date");
                  }}
                  onEndChange={(value) => {
                    form.setValue("end_date", value);
                    form.trigger("end_date");
                  }}
                />
                {/* Validation Message */}
                {(form.formState.errors.start_date ||
                  form.formState.errors.end_date) && (
                  <p className="text-red text-xs mt-1">
                    {/* todo */}
                    {(form as any).formState.errors.start_date?.message ||
                      form.formState.errors.end_date?.message}
                  </p>
                )}
                {/* End Date Logic Validation */}
                {end_date && !isEndDateValid(start_date, end_date) && (
                  <p className="text-red text-xs mt-1">
                    End date must be after start date
                  </p>
                )}
              </div>
            </div>

            {/* Quest Tasks - Same Card */}
            <div className="pt-2 border-t border-subtle-border">
              <h3 className="text-sm font-semibold mb-3 text-primary-text flex items-center gap-2">
                <TargetIcon className="w-3.5 h-3.5 text-red" />
                Campaign Tasks
              </h3>
              <div className="space-y-3">
                {tasks && tasks.length > 0 && (
                  <ul className="space-y-3">
                    {tasks?.map((task: any, index: number) => (
                      <TaskFieldItem
                        key={index}
                        {...{
                          isUpdateAction,
                          reward_system,
                          index,
                          task,
                          setEditingTaskIndex,
                          setIsModalOpen,
                          handleRemoveTask,
                        }}
                      />
                    ))}

                    {invalidTasks.length > 0 && (
                      <div className="bg-yellow-bg border border-yellow rounded-lg p-3">
                        <p className="text-yellow text-sm">
                          {ERROR_BRIEF_INVALID_TASKS(invalidTasks.length)}
                        </p>
                      </div>
                    )}
                  </ul>
                )}

                {/* Add Task Button */}
                <button
                  disabled={isTempDisabled}
                  type="button"
                  onClick={() => {
                    setEditingTaskIndex(null);
                    setIsModalOpen(true);
                  }}
                  className={cn(
                    `w-full border-2 border-dashed border-subtle-border hover:border-red text-secondary-text hover:text-inverse-text font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-2 group py-2.5 px-3 md:py-2.5 md:px-4`,
                    isTempDisabled &&
                      "hover:border-subtle-border hover:text-secondary-text",
                    "disabled:cursor-not-allowed"
                  )}
                >
                  <div className="p-1 rounded-md bg-red group-hover:bg-red transition-colors">
                    <PlusIcon
                      className={`w-3.5 h-3.5 md:w-4 md:h-4 text-inverse-text`}
                    />
                  </div>
                  <span className="text-sm">Add Task</span>
                </button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

export { Step1 };
