// components/tasks/task-form.tsx
"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { tasksApi, projectsApi, type CreateTaskRequest, type UpdateTaskRequest, type Task } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { Avatar } from "@/components/ui/avatar";
import { getProjectColor } from "@/lib/project-colors";
import { PRIORITY_META, PRIORITY_ORDER, STATUS_META, STATUS_ORDER } from "@/lib/task-ui";
import { PROJECT_LIST } from "@/lib/query-keys";
import { useToast } from "@/hooks/use-toast";
import { useUserDirectory } from "@/hooks/use-user-directory";
import type { TaskPriority, TaskStatus } from "@/types/api";

interface TaskFormProps {
  initialData?: Task | null;
  defaultProjectId?: string;
  onSuccess: () => void;
  onClose: () => void;
}

interface FieldError {
  field: string;
  message: string;
}

const UNASSIGNED = "none";

export function TaskForm({ initialData, defaultProjectId, onSuccess, onClose }: TaskFormProps) {
  const { toast } = useToast();
  const { users } = useUserDirectory();
  const isEditing = Boolean(initialData);

  const { data: projectData, isLoading: projectsLoading } = useQuery({
    queryKey: [...PROJECT_LIST, "options"],
    staleTime: 30_000,
    queryFn: () => projectsApi.list(),
  });
  const projects = projectData?.projects ?? [];

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("pending");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [projectId, setProjectId] = useState(defaultProjectId ?? "");
  const [assignedTo, setAssignedTo] = useState(UNASSIGNED);
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!initialData) return;
    setTitle(initialData.title);
    setDescription(initialData.description || "");
    setStatus(initialData.status);
    setPriority(initialData.priority);
    setDueDate(initialData.dueDate ? initialData.dueDate.slice(0, 10) : "");
    setProjectId(initialData.project);
    setAssignedTo(initialData.assignedTo || UNASSIGNED);
  }, [initialData]);

  const errorFor = (field: string) => fieldErrors.find((e) => e.field === field)?.message;
  const clearError = (field: string) => setFieldErrors((prev) => prev.filter((e) => e.field !== field));

  const validate = (): boolean => {
    const next: FieldError[] = [];
    if (!title.trim()) next.push({ field: "title", message: "Title is required" });
    else if (title.length > 200) next.push({ field: "title", message: "Title must be at most 200 characters" });
    if (!projectId) next.push({ field: "project", message: "Choose a project" });
    if (description.length > 2000) next.push({ field: "description", message: "Description must be at most 2000 characters" });
    setFieldErrors(next);
    return next.length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSaving(true);
    try {
      const assignee = assignedTo === UNASSIGNED ? undefined : assignedTo;
      if (isEditing && initialData) {
        const payload: UpdateTaskRequest = {
          title: title.trim(),
          description: description.trim() || undefined,
          status,
          priority,
          dueDate: dueDate || undefined,
          assignedTo: assignee ?? null,
        };
        await tasksApi.update(initialData._id, payload);
        toast({ variant: "success", title: "Task updated", description: "Your changes have been saved." });
      } else {
        const payload: CreateTaskRequest = {
          title: title.trim(),
          description: description.trim() || undefined,
          status,
          priority,
          dueDate: dueDate || undefined,
          project: projectId,
          assignedTo: assignee,
        };
        await tasksApi.create(payload);
        toast({ variant: "success", title: "Task created", description: "Your new task is ready." });
      }
      onSuccess();
    } catch (err: unknown) {
      const apiError = err as { status?: number; data?: { message?: string; errors?: FieldError[] } };
      if (apiError?.status === 400 && apiError.data?.errors) {
        setFieldErrors(apiError.data.errors);
        toast({ variant: "destructive", title: "Please check the form", description: apiError.data.errors.map((x) => x.message).join(", ") });
      } else {
        toast({ variant: "destructive", title: "Could not save task", description: apiError?.data?.message || "Something went wrong. Please try again." });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const knownAssignee = users.some((u) => u.id === assignedTo);

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="title" className="text-sm font-bold">
          Title <span className="text-[#B42318]" aria-hidden="true">*</span>
        </Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            clearError("title");
          }}
          placeholder="What needs to be done?"
          disabled={isSaving}
          autoFocus
          className="h-12 rounded-xl text-[15px]"
          aria-invalid={Boolean(errorFor("title"))}
          aria-describedby={errorFor("title") ? "title-error" : undefined}
        />
        {errorFor("title") ? (
          <p id="title-error" role="alert" className="text-[13px] font-semibold text-[#B42318]">
            {errorFor("title")}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description" className="text-sm font-bold">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            clearError("description");
          }}
          placeholder="Add a few details (optional)"
          rows={3}
          disabled={isSaving}
          className="rounded-xl text-[15px]"
          aria-invalid={Boolean(errorFor("description"))}
        />
        {errorFor("description") ? (
          <p role="alert" className="text-[13px] font-semibold text-[#B42318]">{errorFor("description")}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label className="text-sm font-bold">
            Project <span className="text-[#B42318]" aria-hidden="true">*</span>
          </Label>
          <Select
            value={projectId}
            onValueChange={(v) => {
              setProjectId(v);
              clearError("project");
            }}
            disabled={isSaving || projectsLoading || isEditing}
          >
            <SelectTrigger aria-label="Project" aria-invalid={Boolean(errorFor("project"))}>
              <SelectValue placeholder={projectsLoading ? "Loading projects…" : "Select a project"} />
            </SelectTrigger>
            <SelectContent>
              {projects.map((p) => (
                <SelectItem key={p._id} value={p._id}>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: getProjectColor(p._id) }} aria-hidden="true" />
                    {p.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errorFor("project") ? (
            <p role="alert" className="text-[13px] font-semibold text-[#B42318]">{errorFor("project")}</p>
          ) : null}
          {!projectsLoading && projects.length === 0 ? (
            <p className="text-[13px] text-ink-muted">Create a project first, then add tasks to it.</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-bold">Assign to</Label>
          <Select value={assignedTo} onValueChange={setAssignedTo} disabled={isSaving}>
            <SelectTrigger aria-label="Assign to">
              <SelectValue placeholder="Unassigned" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
              {users.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  <span className="inline-flex items-center gap-2">
                    <Avatar name={u.username} seed={u.id} size={22} />
                    {u.username}
                  </span>
                </SelectItem>
              ))}
              {assignedTo !== UNASSIGNED && !knownAssignee ? (
                <SelectItem value={assignedTo}>Current assignee</SelectItem>
              ) : null}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label className="text-sm font-bold">Status</Label>
          <Segmented
            fill
            label="Status"
            value={status}
            onChange={setStatus}
            disabled={isSaving}
            options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS_META[s].label }))}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-bold">Priority</Label>
          <Segmented
            fill
            label="Priority"
            value={priority}
            onChange={setPriority}
            disabled={isSaving}
            options={PRIORITY_ORDER.map((p) => ({ value: p, label: PRIORITY_META[p].label }))}
          />
        </div>
      </div>

      <div className="max-w-[300px] space-y-2">
        <Label htmlFor="dueDate" className="text-sm font-bold">Due date</Label>
        <DatePicker
          id="dueDate"
          value={dueDate}
          onChange={(val) => {
            setDueDate(val || "");
            clearError("dueDate");
          }}
          disabled={isSaving}
          error={errorFor("dueDate")}
          placeholder="Select due date"
        />
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" loading={isSaving} disabled={isSaving || projectsLoading}>
          {isSaving ? "Saving…" : isEditing ? "Save changes" : "Create task"}
        </Button>
      </div>
    </form>
  );
}
