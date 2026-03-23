import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { usePost, useCreatePost, useUpdatePost } from '@/hooks/use-posts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { CreatePostRequest } from '@/lib/api';

const EMPTY_FORM: CreatePostRequest = {
  title: '',
  content: '',
  status: 'draft',
};

export function PostFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = !!id;

  const { data: postData, isLoading, isError } = usePost(id ?? '');
  const createMutation = useCreatePost();
  const updateMutation = useUpdatePost();

  const [form, setForm] = useState<CreatePostRequest>(EMPTY_FORM);

  useEffect(() => {
    if (isEdit && postData?.data) {
      const d = postData.data;
      setForm({
        title: d.title,
        content: d.content,
        status: d.status,
      });
    }
  }, [isEdit, postData]);

  const setField = <K extends keyof CreatePostRequest>(
    key: K,
    value: CreatePostRequest[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: id!, body: form });
        toast.success('Updated successfully');
      } else {
        await createMutation.mutateAsync(form);
        toast.success('Created successfully');
      }
      navigate('/posts');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : isEdit ? 'Update failed' : 'Create failed');
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  if (isEdit && isLoading) {
    return <p className="text-muted-foreground">Loading...</p>;
  }

  if (isEdit && isError) {
    return <p className="text-destructive">Failed to load data.</p>;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold font-heading">
        {isEdit ? 'Edit Post' : 'New Post'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            value={form.title}
            onChange={(e) => setField('title', e.target.value)}
            maxLength={200}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="content">Content *</Label>
          <Textarea
            id="content"
            value={form.content}
            onChange={(e) => setField('content', e.target.value)}
            rows={8}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select
            value={form.status ?? 'draft'}
            onValueChange={(v) => setField('status', v as 'draft' | 'published')}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="published">Published</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Saving...' : isEdit ? 'Update' : 'Create'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => navigate('/posts')}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
