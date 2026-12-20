// components/projects/project-dialog.tsx — create or edit a project
"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateProjectMutation } from "@/hooks/use-create-project-mutation";
import { useUpdateProjectMutation } from "@/hooks/use-update-project-mutation";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage, getFieldErrorMap } from "@/lib/api/errors";
import type { Project } from "@/types/api";

interface ProjectDialogProps {
  open: boolean;
  project?: Project | null;
  onOpenChange: (open: boolean) => void;
  onSaved?: (project: Project) => void;
}

export function ProjectDialog({ open, project, onOpenChange, onSaved }: ProjectDialogProps) {
  const { toast } = useToast();
  const create = useCreateProjectMutation();
  const update = useUpdateProjectMutation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const saving = create.isPending || update.isPending;

  useEffect(() => {
    if (open) {
      setName(project?.name ?? "");
      setDescription(project?.description ?? "");
      setErrors({});
    }
  }, [open, project]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    const next: Record<string, string> = {};
    if (!trimmed) next.name = "Give the project a name";
    if (description.length > 500) next.description = "Description must be at most 500 characters";
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      const body = { name: trimmed, description: description.trim() || undefined };
      const result = project
        ? await update.mutateAsync({ id: project._id, data: body })
        : await create.mutateAsync(body);
      toast({ variant: "success", title: project ? "Project updated" : "Project created", description: `"${trimmed}" is ready.` });
      onSaved?.(result.project);
      onOpenChange(false);
    } catch (err) {
      const fieldErrors = getFieldErrorMap(err);
      setErrors(fieldErrors);
      toast({ variant: "destructive", title: "Could not save project", description: getErrorMessage(err, "Please try again.") });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="max-w-[520px] p-5 sm:p-7">
        <DialogHeader className="pr-10 text-left">
          <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>Projects group related tasks and show how far along they are.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5" noValidate>
          <div className="space-y-2">
            <Label htmlFor="project-name" className="text-sm font-bold">
              Name <span className="text-[#B42318]" aria-hidden="true">*</span>
            </Label>
            <Input
              id="project-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((c) => ({ ...c, name: "" }));
              }}
              placeholder="e.g. Website redesign"
              autoFocus
              disabled={saving}
              className="h-12 rounded-xl text-[15px]"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "project-name-error" : undefined}
            />
            {errors.name ? <p id="project-name-error" role="alert" className="text-[13px] font-semibold text-[#B42318]">{errors.name}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="project-description" className="text-sm font-bold">Description</Label>
            <Textarea
              id="project-description"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((c) => ({ ...c, description: "" }));
              }}
              rows={3}
              placeholder="What is this project about? (optional)"
              disabled={saving}
              className="rounded-xl text-[15px]"
              aria-invalid={Boolean(errors.description)}
            />
            {errors.description ? <p role="alert" className="text-[13px] font-semibold text-[#B42318]">{errors.description}</p> : null}
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} disabled={saving}>
              {project ? "Save changes" : "Create project"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
