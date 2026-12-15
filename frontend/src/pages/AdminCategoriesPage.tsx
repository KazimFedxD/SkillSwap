import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  FolderKanban,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Skeleton,
  TableRowSkeleton,
  Textarea,
} from '../components/ui';
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '../hooks/useCategories';
import type { CategoryResponse } from '../types/api';
import { extractErrorMessage } from '../utils/errors';

export function AdminCategoriesPage() {
  const [search, setSearch] = useState('');
  const categoriesQuery = useCategories();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryResponse | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<CategoryResponse | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const categories = categoriesQuery.data ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
  }, [categories, search]);

  const totalSkills = useMemo(
    () => categories.reduce((sum, c) => sum + c.skillCount, 0),
    [categories]
  );

  useEffect(() => {
    if (!formOpen) return;
    setFormError(null);
    if (editing) {
      setName(editing.name);
      setDescription(editing.description);
    } else {
      setName('');
      setDescription('');
    }
  }, [formOpen, editing]);

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Category name is required.');
      return;
    }
    if (!description.trim()) {
      setFormError('Category description is required.');
      return;
    }

    const req = { name: name.trim(), description: description.trim() };
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, req });
        toast.success(`Updated category "${req.name}"`);
      } else {
        await createMutation.mutateAsync(req);
        toast.success(`Created category "${req.name}"`);
      }
      setFormOpen(false);
      setEditing(null);
    } catch (err) {
      setFormError(extractErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleting.id);
      toast.success(`Deleted category "${deleting.name}"`);
      setDeleting(null);
    } catch (err) {
      const msg = extractErrorMessage(err);
      setDeleteError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="indigo" icon={<Shield className="h-3 w-3" />}>
              Admin Console
            </Badge>
          </div>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">Category Manager</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage platform skill taxonomy. Live skill counts reflect active catalog listings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            leftIcon={
              <RefreshCw
                className={`h-3.5 w-3.5 ${categoriesQuery.isFetching ? 'animate-spin' : ''}`}
              />
            }
            onClick={() => categoriesQuery.refetch()}
          >
            Sync
          </Button>
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            New Category
          </Button>
        </div>
      </div>

      {/* Stats + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div className="rounded-xl border border-line bg-surface px-3.5 sm:px-4 py-2 text-xs">
            <span className="text-ink-muted">Categories:</span>{' '}
            <strong className="font-mono tabular-nums text-ink">{categories.length}</strong>
          </div>
          <div className="rounded-xl border border-line bg-surface px-3.5 sm:px-4 py-2 text-xs">
            <span className="text-ink-muted">Categorized Skills:</span>{' '}
            <strong className="font-mono tabular-nums text-ink">{totalSkills}</strong>
          </div>
        </div>

        <div className="w-full sm:w-72">
          <Input
            placeholder="Filter categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
      </div>

      {/* Table */}
      {categoriesQuery.isError ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="Could not load categories"
          description={extractErrorMessage(categoriesQuery.error)}
          action={
            <Button size="sm" variant="outline" onClick={() => categoriesQuery.refetch()}>
              Retry
            </Button>
          }
        />
      ) : !categoriesQuery.isLoading && filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title={categories.length === 0 ? 'No categories defined yet' : 'No matching categories'}
          description={
            categories.length === 0
              ? 'Create your first category so members can organize their skills.'
              : 'Clear your search query to view all categories.'
          }
          action={
            categories.length === 0 ? (
              <Button
                size="sm"
                variant="primary"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                Create Category
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setSearch('')}>
                Clear Search
              </Button>
            )
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          {/* Mobile Category List */}
          <div className="sm:hidden divide-y divide-line">
            {categoriesQuery.isLoading
              ? Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="p-4 space-y-2">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-4 w-56" />
                  </div>
                ))
              : filtered.map((cat) => (
                  <div key={cat.id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs text-ink-muted shrink-0">#{cat.id}</span>
                        <span className="text-sm font-bold text-ink truncate">{cat.name}</span>
                      </div>
                      <Badge variant={cat.skillCount > 0 ? 'indigo' : 'slate'}>
                        <span className="font-mono tabular-nums">
                          {cat.skillCount} {cat.skillCount === 1 ? 'skill' : 'skills'}
                        </span>
                      </Badge>
                    </div>
                    <p className="text-xs text-ink-secondary leading-relaxed">{cat.description}</p>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        size="xs"
                        variant="outline"
                        leftIcon={<Pencil className="h-3 w-3" />}
                        onClick={() => {
                          setEditing(cat);
                          setFormOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                        leftIcon={<Trash2 className="h-3 w-3" />}
                        onClick={() => {
                          setDeleteError(null);
                          setDeleting(cat);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-subtle/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3 w-16">ID</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Skill Count</th>
                  <th className="px-4 py-3 text-right w-40">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {categoriesQuery.isLoading
                  ? Array.from({ length: 4 }).map((_, idx) => <TableRowSkeleton key={idx} cols={5} />)
                  : filtered.map((cat) => (
                      <tr key={cat.id} className="hover:bg-subtle/50 transition-colors">
                        <td className="px-4 py-3.5 font-mono text-xs text-ink-muted">#{cat.id}</td>
                        <td className="px-4 py-3.5 font-semibold text-ink whitespace-nowrap">
                          {cat.name}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-ink-secondary max-w-md">
                          {cat.description}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Badge variant={cat.skillCount > 0 ? 'indigo' : 'slate'}>
                            <span className="font-mono tabular-nums">
                              {cat.skillCount} {cat.skillCount === 1 ? 'skill' : 'skills'}
                            </span>
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="xs"
                              variant="outline"
                              leftIcon={<Pencil className="h-3 w-3" />}
                              onClick={() => {
                                setEditing(cat);
                                setFormOpen(true);
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              size="xs"
                              variant="ghost"
                              className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                              leftIcon={<Trash2 className="h-3 w-3" />}
                              onClick={() => {
                                setDeleteError(null);
                                setDeleting(cat);
                              }}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create / Edit Category Modal */}
      <Modal
        open={formOpen}
        onClose={isSaving ? () => undefined : () => setFormOpen(false)}
        title={editing ? `Edit Category #${editing.id}` : 'Create New Category'}
        description="Category names must be unique (case-insensitive)."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setFormOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="admin-category-form"
              variant="primary"
              size="sm"
              isLoading={isSaving}
            >
              {editing ? 'Save Changes' : 'Create Category'}
            </Button>
          </>
        }
      >
        <form id="admin-category-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            label="Category Name"
            placeholder="e.g., Data Engineering"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <Textarea
            label="Description"
            rows={3}
            placeholder="Briefly describe the skills that belong in this category..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </form>
      </Modal>

      {/* Safe Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleteMutation.isPending}
        title={deleting ? `Delete "${deleting.name}"?` : 'Delete Category'}
        description={
          deleting ? (
            <div className="space-y-2">
              <p>
                Deleting <strong>{deleting.name}</strong> will also cascade-delete its{' '}
                <strong className="font-mono">{deleting.skillCount}</strong> unreferenced{' '}
                {deleting.skillCount === 1 ? 'skill' : 'skills'}.
              </p>
              <p className="text-xs text-ink-muted">
                Safety protection: Deletion will be blocked by the server if any skill in this
                category is currently referenced by an Exchange or Favour.
              </p>
            </div>
          ) : (
            ''
          )
        }
        confirmLabel="Delete Category"
        confirmVariant="danger"
        errorMessage={deleteError}
      />
    </div>
  );
}
