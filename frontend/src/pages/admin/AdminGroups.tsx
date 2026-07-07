import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { PlayerChip } from "@/components/PlayerChip";
import { SectionTitle } from "@/components/SectionTitle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import {
  useCreateGroup,
  useDeleteGroup,
  useGroups,
  useReorderGroups,
  useUpdateGroup,
} from "@/api/hooks/useGroups";
import { useTournaments } from "@/api/hooks/useTournament";
import type { GroupWithPlayers } from "@/api/types";

interface GroupFormValues {
  name: string;
  tournamentId: string;
}

export default function AdminGroups() {
  const groupsQuery = useGroups();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<GroupWithPlayers | null>(null);
  const [deleting, setDeleting] = useState<GroupWithPlayers | null>(null);

  if (groupsQuery.isLoading) {
    return <Loader label="Loading groups…" />;
  }
  if (groupsQuery.isError) {
    return (
      <ErrorState
        message={
          groupsQuery.error instanceof Error
            ? groupsQuery.error.message
            : undefined
        }
        onRetry={() => void groupsQuery.refetch()}
      />
    );
  }

  const groups = groupsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <SectionTitle
        kicker="Structure"
        title="Group management"
        description="Create, rename, reorder, and delete groups."
        actions={
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button variant="gold">
                <Plus className="h-4 w-4" />
                Add group
              </Button>
            </DialogTrigger>
            <DialogContent>
              <CreateGroupBody onClose={() => setCreateOpen(false)} />
            </DialogContent>
          </Dialog>
        }
      />

      {groups.length === 0 ? (
        <EmptyState
          icon={Plus}
          title="No groups yet"
          description="Add your first group to start organizing players."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {groups.map((g, idx) => (
            <GroupCard
              key={g.id}
              group={g}
              isFirst={idx === 0}
              isLast={idx === groups.length - 1}
              onEdit={() => setEditing(g)}
              onDelete={() => setDeleting(g)}
            />
          ))}
        </div>
      )}

      <EditGroupDialog
        group={editing}
        onClose={() => setEditing(null)}
      />
      <DeleteGroupDialog
        group={deleting}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function CreateGroupBody({ onClose }: { onClose: () => void }) {
  const createGroup = useCreateGroup();
  const tournamentsQuery = useTournaments();
  const tournaments = tournamentsQuery.data ?? [];
  const form = useForm<GroupFormValues>({
    defaultValues: { name: "", tournamentId: "" },
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>New group</DialogTitle>
        <DialogDescription>
          Groups hold players during the group stage.
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form
          id="create-group-form"
          onSubmit={form.handleSubmit((values) =>
            createGroup.mutate(
              {
                name: values.name.trim(),
                tournamentId: Number(values.tournamentId),
              },
              {
                onSuccess: () => {
                  toast({ title: "Group created" });
                  onClose();
                },
                onError: (e) =>
                  toast({
                    title: "Could not create group",
                    description: e.message,
                    variant: "destructive",
                  }),
              },
            ),
          )}
          className="space-y-4"
        >
          <FormField
            control={form.control}
            name="name"
            rules={{ required: "Name is required" }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Group name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Group A" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="tournamentId"
            rules={{ required: "Tournament is required" }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tournament</FormLabel>
                <FormControl>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a tournament" />
                    </SelectTrigger>
                    <SelectContent>
                      {tournaments.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
            <Button type="submit" variant="gold" disabled={createGroup.isPending}>
              Create group
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}

interface GroupCardProps {
  group: GroupWithPlayers;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function GroupCard({
  group,
  isFirst,
  isLast,
  onEdit,
  onDelete,
}: GroupCardProps) {
  const reorder = useReorderGroups();
  const move = (dir: "up" | "down") => {
    const swapWith = dir === "up" ? group.orderIdx - 1 : group.orderIdx + 1;
    reorder.mutate(
      [
        { id: group.id, orderIdx: swapWith },
      ],
      {
        onError: (e) =>
          toast({
            title: "Could not reorder",
            description: e.message,
            variant: "destructive",
          }),
      },
    );
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <h3 className="text-display text-xl font-bold text-accent">
            {group.name}
          </h3>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Order #{group.orderIdx + 1} · {group.players.length} players
          </p>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            disabled={isFirst}
            onClick={() => move("up")}
            aria-label="Move up"
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            disabled={isLast}
            onClick={() => move("down")}
            aria-label="Move down"
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onEdit} aria-label="Rename">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label="Delete"
            className="text-red-400 hover:text-red-300"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {group.players.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No players in this group yet.
          </p>
        ) : (
          <ul className="space-y-1">
            {group.players.map((p) => (
              <li key={p.id}>
                <PlayerChip
                  playerId={p.id}
                  name={p.name}
                  avatarUrl={p.avatarUrl}
                  size="sm"
                  plain
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

interface EditGroupDialogProps {
  group: GroupWithPlayers | null;
  onClose: () => void;
}

function EditGroupDialog({ group, onClose }: EditGroupDialogProps) {
  const updateGroup = useUpdateGroup();
  const form = useForm<GroupFormValues>({
    defaultValues: { name: group?.name ?? "" },
  });

  return (
    <Dialog
      open={group !== null}
      onOpenChange={(o) => {
        if (!o) {
          form.reset();
          onClose();
        }
      }}
    >
      {group ? (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename {group.name}</DialogTitle>
            <DialogDescription>Update the group name.</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((values) =>
                updateGroup.mutate(
                  { id: group.id, name: values.name.trim() },
                  {
                    onSuccess: () => {
                      toast({ title: "Group renamed" });
                      onClose();
                    },
                    onError: (e) =>
                      toast({
                        title: "Could not rename group",
                        description: e.message,
                        variant: "destructive",
                      }),
                  },
                ),
              )}
              className="space-y-4"
            >
              <FormField
                control={form.control}
                name="name"
                rules={{ required: "Name is required" }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Group name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit" variant="gold">
                  Save changes
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

interface DeleteGroupDialogProps {
  group: GroupWithPlayers | null;
  onClose: () => void;
}

function DeleteGroupDialog({ group, onClose }: DeleteGroupDialogProps) {
  const deleteGroup = useDeleteGroup();
  return (
    <Dialog open={group !== null} onOpenChange={(o) => !o && onClose()}>
      {group ? (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {group.name}?</DialogTitle>
            <DialogDescription>
              This cannot be undone. Groups with players cannot be deleted —
              reassign or delete the players first.
            </DialogDescription>
          </DialogHeader>
          {group.players.length > 0 ? (
            <p className="rounded-md border border-amber-700/60 bg-amber-900/20 px-4 py-3 text-sm text-amber-300">
              This group still has {group.players.length}{" "}
              player{group.players.length === 1 ? "" : "s"}. Remove or
              reassign them first.
            </p>
          ) : null}
          <DialogFooter>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={group.players.length > 0}
              onClick={() =>
                deleteGroup.mutate(group.id, {
                  onSuccess: () => {
                    toast({ title: "Group deleted" });
                    onClose();
                  },
                  onError: (e) =>
                    toast({
                      title: "Could not delete group",
                      description: e.message,
                      variant: "destructive",
                    }),
                })
              }
            >
              <Trash2 className="h-4 w-4" />
              Delete group
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
