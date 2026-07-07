import { useState } from "react";
import { useForm } from "react-hook-form";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { PlayerChip } from "@/components/PlayerChip";
import { SectionTitle } from "@/components/SectionTitle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { useGroups } from "@/api/hooks/useGroups";
import {
  useAssignGroup,
  useCreatePlayer,
  useDeletePlayer,
  usePlayers,
  useUpdatePlayer,
} from "@/api/hooks/usePlayers";
import type { GroupWithPlayers, Player } from "@/api/types";

interface PlayerFormValues {
  name: string;
  groupId: string;
  avatarUrl: string;
}

export default function AdminPlayers() {
  const playersQuery = usePlayers();
  const groupsQuery = useGroups();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Player | null>(null);
  const [deleting, setDeleting] = useState<Player | null>(null);

  if (playersQuery.isLoading || groupsQuery.isLoading) {
    return <Loader label="Loading players…" />;
  }
  if (playersQuery.isError) {
    return (
      <ErrorState
        message={
          playersQuery.error instanceof Error
            ? playersQuery.error.message
            : undefined
        }
        onRetry={() => void playersQuery.refetch()}
      />
    );
  }

  const players = playersQuery.data ?? [];
  const groups = groupsQuery.data ?? [];
  const groupName = (id: number | null) =>
    id === null ? "Unassigned" : groups.find((g) => g.id === id)?.name ?? `Group ${id}`;

  return (
    <div className="space-y-6">
      <SectionTitle
        kicker="Roster"
        title="Player management"
        description="Create, edit, group, and delete players."
        actions={
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button variant="gold">
                <Plus className="h-4 w-4" />
                Add player
              </Button>
            </DialogTrigger>
            <DialogContent>
              <CreatePlayerBody
                groups={groups}
                onClose={() => setCreateOpen(false)}
              />
            </DialogContent>
          </Dialog>
        }
      />

      {players.length === 0 ? (
        <EmptyState
          icon={Plus}
          title="No players yet"
          description="Add your first player to get the tournament started."
        />
      ) : (
        <div className="rounded-lg border border-navy-700 bg-navy-900/30">
          <Table>
            <TableHeader>
              <TableRow className="border-navy-700 hover:bg-transparent">
                <TableHead>Player</TableHead>
                <TableHead>Group</TableHead>
                <TableHead className="text-center">P</TableHead>
                <TableHead className="text-center">W</TableHead>
                <TableHead className="text-center">Pts</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {players.map((p) => (
                <TableRow key={p.id} className="border-navy-800">
                  <TableCell>
                    <PlayerChip
                      playerId={p.id}
                      name={p.name}
                      avatarUrl={p.avatarUrl}
                      size="sm"
                      plain
                    />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {groupName(p.groupId)}
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground tabular-nums">
                    {p.played}
                  </TableCell>
                  <TableCell className="text-center text-black tabular-nums">
                    {p.wins}
                  </TableCell>
                  <TableCell className="text-center font-display font-bold text-gold tabular-nums">
                    {p.points}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditing(p)}
                        aria-label={`Edit ${p.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleting(p)}
                        aria-label={`Delete ${p.name}`}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <EditPlayerDialog
        player={editing}
        onClose={() => setEditing(null)}
        groups={groups}
      />
      <DeletePlayerDialog
        player={deleting}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

interface CreatePlayerBodyProps {
  groups: GroupWithPlayers[];
  onClose: () => void;
}

function CreatePlayerBody({ groups, onClose }: CreatePlayerBodyProps) {
  const createPlayer = useCreatePlayer();
  return (
    <>
      <DialogHeader>
        <DialogTitle>New player</DialogTitle>
        <DialogDescription>
          Add a player to the roster. Group assignment is optional.
        </DialogDescription>
      </DialogHeader>
      <PlayerForm
        groups={groups}
        submitLabel="Create player"
        onSubmit={(values) =>
          createPlayer.mutate(
            {
              name: values.name.trim(),
              groupId: values.groupId ? Number(values.groupId) : null,
              avatarUrl: values.avatarUrl.trim() || null,
            },
            {
              onSuccess: () => {
                toast({ title: "Player created" });
                onClose();
              },
              onError: (e) =>
                toast({
                  title: "Could not create player",
                  description: e.message,
                  variant: "destructive",
                }),
            },
          )
        }
      />
    </>
  );
}

interface PlayerFormProps {
  groups: GroupWithPlayers[];
  defaultValues?: Partial<PlayerFormValues>;
  onSubmit: (values: PlayerFormValues) => void;
  submitLabel?: string;
}

function PlayerForm({
  groups,
  defaultValues,
  onSubmit,
  submitLabel = "Save",
}: PlayerFormProps) {
  const form = useForm<PlayerFormValues>({
    defaultValues: {
      name: defaultValues?.name ?? "",
      groupId: defaultValues?.groupId ?? "",
      avatarUrl: defaultValues?.avatarUrl ?? "",
    },
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <FormField
          control={form.control}
          name="name"
          rules={{ required: "Name is required" }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Player name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="groupId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Group</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="">Unassigned</SelectItem>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={String(g.id)}>
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="avatarUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Avatar URL (optional)</FormLabel>
              <FormControl>
                <Input placeholder="https://…" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="submit" variant="gold">
            {submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

interface EditPlayerDialogProps {
  player: Player | null;
  groups: GroupWithPlayers[];
  onClose: () => void;
}

function EditPlayerDialog({ player, groups, onClose }: EditPlayerDialogProps) {
  const updatePlayer = useUpdatePlayer();
  const assignGroup = useAssignGroup();

  return (
    <Dialog open={player !== null} onOpenChange={(o) => !o && onClose()}>
      {player ? (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit {player.name}</DialogTitle>
            <DialogDescription>
              Update name, group, or avatar URL.
            </DialogDescription>
          </DialogHeader>
          <PlayerForm
            groups={groups}
            defaultValues={{
              name: player.name,
              groupId: player.groupId ? String(player.groupId) : "",
              avatarUrl: player.avatarUrl ?? "",
            }}
            submitLabel="Save changes"
            onSubmit={(values) => {
              const id = player.id;
              updatePlayer.mutate(
                {
                  id,
                  input: {
                    name: values.name.trim(),
                    groupId: values.groupId ? Number(values.groupId) : null,
                    avatarUrl: values.avatarUrl.trim() || null,
                  },
                },
                {
                  onSuccess: () => {
                    if (values.groupId) {
                      assignGroup.mutate(
                        { id, groupId: Number(values.groupId) },
                        {
                          onSuccess: () => {
                            toast({ title: "Player updated" });
                            onClose();
                          },
                        },
                      );
                    } else {
                      toast({ title: "Player updated" });
                      onClose();
                    }
                  },
                  onError: (e) =>
                    toast({
                      title: "Update failed",
                      description: e.message,
                      variant: "destructive",
                    }),
                },
              );
            }}
          />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

interface DeletePlayerDialogProps {
  player: Player | null;
  onClose: () => void;
}

function DeletePlayerDialog({ player, onClose }: DeletePlayerDialogProps) {
  const deletePlayer = useDeletePlayer();
  return (
    <Dialog open={player !== null} onOpenChange={(o) => !o && onClose()}>
      {player ? (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {player.name}?</DialogTitle>
            <DialogDescription>
              This cannot be undone. The player will be removed from the roster.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-3 rounded-md border border-navy-700 bg-navy-900/40 px-4 py-3">
            <Avatar>
              {player.avatarUrl ? (
                <AvatarImage src={player.avatarUrl} alt={player.name} />
              ) : null}
              <AvatarFallback>{player.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-black">{player.name}</p>
              <p className="text-xs text-muted-foreground">
                {player.played} matches played
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                deletePlayer.mutate(player.id, {
                  onSuccess: () => {
                    toast({ title: "Player deleted" });
                    onClose();
                  },
                  onError: (e) =>
                    toast({
                      title: "Delete failed",
                      description: e.message,
                      variant: "destructive",
                    }),
                })
              }
            >
              <Trash2 className="h-4 w-4" />
              Delete player
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
