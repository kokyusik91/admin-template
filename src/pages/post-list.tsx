import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useFilters } from "@/hooks/use-filters";
import { postFilters } from "@/filters/post-filters";
import { usePosts, useDeletePost } from "@/hooks/use-posts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { DeleteDialog } from "@/components/delete-dialog";

function formatDate(dateStr: string) {
  return dateStr.slice(0, 10);
}

export function PostListPage() {
  const filters = useFilters({
    fields: postFilters,
    pagination: { page: { default: "1" }, limit: { default: "20" } },
    mode: "manual",
  });

  const { data, isLoading, isError } = usePosts(filters.serverParams);
  const deleteMutation = useDeletePost();
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const totalPages = data?.meta
    ? Math.ceil(data.meta.total / filters.pagination.pageSize)
    : 1;

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success(`"${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold font-heading">Posts</h1>
        <Button asChild>
          <Link to="/posts/new">New Post</Link>
        </Button>
      </div>

      {/* Filters — layout freely per page */}
      <div className="flex gap-3">
        <Input
          placeholder="Search..."
          value={filters.values.search}
          onChange={(e) => filters.set("search", e.target.value)}
          className="max-w-xs"
        />
        <Select
          value={filters.values.status || "all"}
          onValueChange={(v) => filters.set("status", v === "all" ? "" : v)}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="published">Published</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={filters.apply} disabled={!filters.isDirty}>
          Search
        </Button>
        <Button variant="outline" onClick={filters.reset}>
          Reset
        </Button>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : isError ? (
        <p className="text-destructive">Failed to load data.</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {data?.meta?.total ?? 0} total
          </p>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead className="w-[100px]">Status</TableHead>
                  <TableHead className="w-[120px]">Created</TableHead>
                  <TableHead className="w-[140px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!data?.data.length ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center text-muted-foreground"
                    >
                      No posts found.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.data.map((post) => (
                    <TableRow key={post.id}>
                      <TableCell className="font-medium">
                        {post.title}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            post.status === "published"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {post.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(post.createdAt)}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" asChild>
                            <Link to={`/posts/${post.id}/edit`}>Edit</Link>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() =>
                              setDeleteTarget({
                                id: post.id,
                                name: post.title,
                              })
                            }
                          >
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={filters.pagination.pageIndex <= 0}
                onClick={() =>
                  filters.onPaginationChange((prev: { pageIndex: number; pageSize: number }) => ({
                    ...prev,
                    pageIndex: prev.pageIndex - 1,
                  }))
                }
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                {filters.pagination.pageIndex + 1} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={filters.pagination.pageIndex >= totalPages - 1}
                onClick={() =>
                  filters.onPaginationChange((prev: { pageIndex: number; pageSize: number }) => ({
                    ...prev,
                    pageIndex: prev.pageIndex + 1,
                  }))
                }
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      <DeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Post"
        itemName={deleteTarget?.name ?? ""}
        onConfirm={handleDelete}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
