'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CheckSquare,
  Folder,
  Image as ImageIcon,
  ImagePlus,
  Images,
  LayoutGrid,
  List,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { showErrorAlert, showSuccessAlert, showDeleteConfirm } from '@/lib/alerts';
import useAdminContent from '@/hooks/use-admin-content';
import { AdminImageUploadField } from '@/components/admin-image-upload-field';
import { useUploadAdminImageMutation } from '@/features/admin/adminApi';
import { optimizeImageUrl } from '@/lib/image-url';
import { compressImageFile } from '@/lib/compress-image';

const CATEGORY_OPTIONS = [
  { value: 'events', label: 'Events' },
  { value: 'picnic', label: 'Picnic' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'recent', label: 'Recent' },
  { value: 'old', label: 'Old' },
  { value: 'other', label: 'Other' },
];

const normalizeCategory = (category) => {
  const raw = (category || 'events').toString().trim().toLowerCase();
  return raw === 'event' ? 'events' : raw;
};

const getItemEventId = (item) => {
  if (!item?.eventId) return null;
  if (typeof item.eventId === 'object') {
    return item.eventId._id || item.eventId.id || null;
  }
  return item.eventId;
};

const titleFromFilename = (filename = '') =>
  filename
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'Club Photo';

const formatShortDate = (value) => {
  if (!value) return 'No date';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'No date';
  return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getErrorMessage = (error, fallback) =>
  error?.data?.message || error?.error || error?.message || fallback;

export function GalleryContent() {
  const { items: galleryItems, createItem, updateItem, deleteItem, isLoading } = useAdminContent('gallery', []);
  const {
    items: eventList,
    createItem: createEvent,
    updateItem: updateEvent,
    deleteItem: deleteEvent,
  } = useAdminContent('gallery-events', []);
  const [uploadImage] = useUploadAdminImageMutation();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [eventFilter, setEventFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedIds, setSelectedIds] = useState([]);

  // Single photo dialog
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [photoFormData, setPhotoFormData] = useState({
    title: '',
    imageUrl: '',
    category: 'events',
    eventId: null,
    description: '',
    featured: false,
    order: 0,
  });

  // Batch upload dialog
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [batchFiles, setBatchFiles] = useState([]);
  const [batchEventId, setBatchEventId] = useState(null);
  const [batchCategory, setBatchCategory] = useState('events');
  const [batchFeatured, setBatchFeatured] = useState(false);
  const [batchUploading, setBatchUploading] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ done: 0, total: 0 });

  // Events manager dialog
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [editingEventItem, setEditingEventItem] = useState(null);
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventFormData, setEventFormData] = useState({
    title: '',
    description: '',
    eventDate: '',
    featured: false,
    order: 0,
  });
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState(null);

  // Bulk toolbar state
  const [bulkEventTarget, setBulkEventTarget] = useState('none');
  const [bulkCategoryTarget, setBulkCategoryTarget] = useState('events');
  const [bulkBusy, setBulkBusy] = useState(false);

  const eventLookup = useMemo(() => {
    const map = {};
    eventList.forEach((ev) => {
      map[ev.id] = ev;
    });
    return map;
  }, [eventList]);

  const photoCountsByEvent = useMemo(() => {
    const counts = { ungrouped: 0 };
    galleryItems.forEach((item) => {
      const eid = getItemEventId(item);
      if (!eid) counts.ungrouped += 1;
      else counts[eid] = (counts[eid] || 0) + 1;
    });
    return counts;
  }, [galleryItems]);

  const sortedEvents = useMemo(
    () =>
      [...eventList].sort(
        (a, b) => new Date(b.eventDate || 0).getTime() - new Date(a.eventDate || 0).getTime()
      ),
    [eventList]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return galleryItems.filter((item) => {
      const eid = getItemEventId(item);
      const evTitle = (
        (typeof item.eventId === 'object' ? item.eventId?.title : eventLookup[eid]?.title) || ''
      ).toLowerCase();
      const matchesSearch =
        !q ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        evTitle.includes(q);
      const itemCat = normalizeCategory(item.category);
      const matchesCategory = categoryFilter === 'all' || itemCat === categoryFilter;
      const matchesEvent =
        eventFilter === 'all' ||
        (eventFilter === 'none' && !eid) ||
        eid === eventFilter;
      return matchesSearch && matchesCategory && matchesEvent;
    });
  }, [galleryItems, eventLookup, search, categoryFilter, eventFilter]);

  const featuredPhotosCount = useMemo(
    () => galleryItems.filter((item) => Boolean(item.featured)).length,
    [galleryItems]
  );

  // Drop stale selections when filters/items change
  useEffect(() => {
    const visibleSet = new Set(filteredItems.map((item) => item.id));
    setSelectedIds((prev) => prev.filter((id) => visibleSet.has(id)));
  }, [filteredItems]);

  const batchFilesRef = useRef([]);
  batchFilesRef.current = batchFiles;

  // Revoke any remaining batch object URLs only on unmount
  useEffect(() => {
    return () => {
      batchFilesRef.current.forEach((entry) => {
        if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
      });
    };
  }, []);

  const defaultEventForUpload =
    eventFilter !== 'all' && eventFilter !== 'none' ? eventFilter : null;

  const openCreatePhoto = (preselectedEventId = defaultEventForUpload) => {
    setEditingPhoto(null);
    setPhotoFormData({
      title: '',
      imageUrl: '',
      category: categoryFilter !== 'all' ? categoryFilter : 'events',
      eventId: preselectedEventId,
      description: '',
      featured: false,
      order: 0,
    });
    setPhotoDialogOpen(true);
  };

  const openEditPhoto = (item) => {
    setEditingPhoto(item);
    setPhotoFormData({
      title: item.title || '',
      imageUrl: item.imageUrl || '',
      category: normalizeCategory(item.category),
      eventId: getItemEventId(item),
      description: item.description || '',
      featured: Boolean(item.featured),
      order: Number.isFinite(item.order) ? item.order : 0,
    });
    setPhotoDialogOpen(true);
  };

  const handleSavePhoto = async () => {
    setSavingPhoto(true);
    try {
      const payload = {
        ...photoFormData,
        title: photoFormData.title.trim(),
        imageUrl: photoFormData.imageUrl.trim(),
        order: Number(photoFormData.order) || 0,
      };
      if (editingPhoto) {
        await updateItem(editingPhoto.id, payload);
        showSuccessAlert('Photo Updated', `"${payload.title}" has been updated.`);
      } else {
        await createItem({ ...payload, uploadedBy: 'Admin' });
        showSuccessAlert('Photo Added', `"${payload.title}" has been added to the gallery.`);
      }
      setPhotoDialogOpen(false);
    } catch (error) {
      showErrorAlert('Save Failed', getErrorMessage(error, 'Failed to save gallery photo.'));
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleToggleFeatured = async (item) => {
    try {
      await updateItem(item.id, { featured: !item.featured });
    } catch (error) {
      showErrorAlert('Update Failed', getErrorMessage(error, 'Could not update featured state.'));
    }
  };

  const handleDeletePhoto = async (item) => {
    const result = await showDeleteConfirm(item.title || 'Photo');
    if (!result.isConfirmed) return;
    try {
      await deleteItem(item.id);
      showSuccessAlert('Deleted', 'Photo has been deleted.');
    } catch (error) {
      showErrorAlert('Delete Failed', getErrorMessage(error, 'Failed to delete photo.'));
    }
  };

  // Batch upload handlers
  const openBatchDialog = (preselectedEventId = defaultEventForUpload) => {
    setBatchFiles([]);
    setBatchEventId(preselectedEventId);
    setBatchCategory(categoryFilter !== 'all' ? categoryFilter : 'events');
    setBatchFeatured(false);
    setBatchProgress({ done: 0, total: 0 });
    setBatchDialogOpen(true);
  };

  const handleSelectBatchFiles = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    const nextEntries = files.map((file, idx) => ({
      key: `${file.name}-${file.size}-${Date.now()}-${idx}`,
      file,
      title: titleFromFilename(file.name),
      previewUrl: URL.createObjectURL(file),
    }));
    setBatchFiles((prev) => [...prev, ...nextEntries]);
    event.target.value = '';
  };

  const removeBatchFile = (key) => {
    setBatchFiles((prev) => {
      const target = prev.find((f) => f.key === key);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.key !== key);
    });
  };

  const handleBatchUploadSubmit = async () => {
    if (!batchFiles.length) return;
    setBatchUploading(true);
    setBatchProgress({ done: 0, total: batchFiles.length });

    let successCount = 0;
    const failedEntries = [];

    for (let i = 0; i < batchFiles.length; i++) {
      const entry = batchFiles[i];
      try {
        const processedFile = await compressImageFile(entry.file);
        const body = new FormData();
        body.append('image', processedFile);
        body.append('folder', 'cpccu/gallery');
        const uploadRes = await uploadImage(body).unwrap();
        const url = uploadRes?.data?.url;
        if (!url) throw new Error('Upload completed without an image URL.');

        await createItem({
          title: entry.title.trim() || titleFromFilename(entry.file.name),
          imageUrl: url,
          category: batchCategory,
          eventId: batchEventId,
          featured: batchFeatured,
          order: i,
          uploadedBy: 'Admin',
        });
        successCount += 1;
        if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
      } catch (error) {
        failedEntries.push({ entry, message: getErrorMessage(error, 'Upload failed') });
      }
      setBatchProgress({ done: i + 1, total: batchFiles.length });
    }

    setBatchUploading(false);

    if (failedEntries.length === 0) {
      setBatchFiles([]);
      setBatchDialogOpen(false);
      showSuccessAlert(
        'Batch Upload Complete',
        `${successCount} ${successCount === 1 ? 'photo' : 'photos'} added to the gallery.`
      );
    } else {
      setBatchFiles(failedEntries.map((f) => f.entry));
      showErrorAlert(
        'Partial Upload',
        `Uploaded ${successCount} photo(s), but ${failedEntries.length} failed (${failedEntries[0].message}). Remaining files are kept in the queue to retry.`
      );
    }
  };

  // Bulk selection handlers
  const allFilteredSelected =
    filteredItems.length > 0 && selectedIds.length === filteredItems.length;

  const toggleSelectAll = () => {
    setSelectedIds(allFilteredSelected ? [] : filteredItems.map((item) => item.id));
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkAssignEvent = async () => {
    if (!selectedIds.length) return;
    setBulkBusy(true);
    try {
      const targetEventId = bulkEventTarget === 'none' ? null : bulkEventTarget;
      await Promise.all(selectedIds.map((id) => updateItem(id, { eventId: targetEventId })));
      showSuccessAlert('Updated', `Updated event for ${selectedIds.length} photo(s).`);
      setSelectedIds([]);
    } catch (error) {
      showErrorAlert('Bulk Update Failed', getErrorMessage(error, 'Failed to move selected photos.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkChangeCategory = async () => {
    if (!selectedIds.length) return;
    setBulkBusy(true);
    try {
      await Promise.all(selectedIds.map((id) => updateItem(id, { category: bulkCategoryTarget })));
      showSuccessAlert('Updated', `Updated category for ${selectedIds.length} photo(s).`);
      setSelectedIds([]);
    } catch (error) {
      showErrorAlert('Bulk Update Failed', getErrorMessage(error, 'Failed to update categories.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    const result = await showDeleteConfirm(`${selectedIds.length} selected photo(s)`);
    if (!result.isConfirmed) return;
    setBulkBusy(true);
    try {
      await Promise.all(selectedIds.map((id) => deleteItem(id)));
      showSuccessAlert('Deleted', `Deleted ${selectedIds.length} photo(s).`);
      setSelectedIds([]);
    } catch (error) {
      showErrorAlert('Bulk Delete Failed', getErrorMessage(error, 'Failed to delete selected photos.'));
    } finally {
      setBulkBusy(false);
    }
  };

  // Event manager handlers
  const resetEventForm = () => {
    setEditingEventItem(null);
    setEventFormData({ title: '', description: '', eventDate: '', featured: false, order: 0 });
  };

  const openCreateEvent = () => {
    resetEventForm();
    setEventDialogOpen(true);
  };

  const openEditEventItem = (event) => {
    setEditingEventItem(event);
    setEventFormData({
      title: event.title || '',
      description: event.description || '',
      eventDate: event.eventDate ? new Date(event.eventDate).toISOString().split('T')[0] : '',
      featured: Boolean(event.featured),
      order: Number.isFinite(event.order) ? event.order : 0,
    });
    setEventDialogOpen(true);
  };

  const handleSaveEvent = async () => {
    setSavingEvent(true);
    try {
      const payload = {
        ...eventFormData,
        title: eventFormData.title.trim(),
        order: Number(eventFormData.order) || 0,
      };
      if (editingEventItem) {
        await updateEvent(editingEventItem.id, payload);
        showSuccessAlert('Event Updated', `"${payload.title}" has been updated.`);
        resetEventForm();
      } else {
        await createEvent(payload);
        showSuccessAlert('Event Created', `"${payload.title}" has been created.`);
        resetEventForm();
      }
    } catch (error) {
      showErrorAlert('Save Failed', getErrorMessage(error, 'Failed to save gallery event.'));
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEventItem = (event) => {
    setEventToDelete(event);
    setDeleteConfirmOpen(true);
  };

  const confirmDeleteEvent = async () => {
    if (eventToDelete) {
      try {
        await deleteEvent(eventToDelete.id);
        if (eventFilter === eventToDelete.id) setEventFilter('all');
        showSuccessAlert('Deleted', 'Event has been deleted.');
      } catch (error) {
        showErrorAlert('Delete Failed', getErrorMessage(error, 'Failed to delete event.'));
      }
      setEventToDelete(null);
    }
    setDeleteConfirmOpen(false);
  };

  if (isLoading) {
    return <div className="p-8 text-muted-foreground">Loading gallery manager...</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-balance">Gallery Manager</h1>
          <p className="text-muted-foreground">
            Organize club event albums, batch-upload photos, and manage featured highlights.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={openCreateEvent} variant="outline" className="gap-2">
            <Folder className="size-4" />
            Manage Events
          </Button>
          <Button onClick={() => openBatchDialog()} variant="secondary" className="gap-2">
            <Images className="size-4" />
            Batch Upload
          </Button>
          <Button onClick={() => openCreatePhoto()} className="gap-2">
            <Plus className="size-4" />
            Add Photo
          </Button>
        </div>
      </div>

      {/* Quick KPI Overview */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between pt-5 pb-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Photos</p>
              <p className="text-2xl font-bold">{galleryItems.length}</p>
              <p className="text-xs text-muted-foreground">{featuredPhotosCount} featured</p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ImageIcon className="size-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-5 pb-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Event Albums</p>
              <p className="text-2xl font-bold">{eventList.length}</p>
              <p className="text-xs text-muted-foreground">
                {eventList.filter((e) => e.featured).length} featured
              </p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarDays className="size-5" />
            </div>
          </CardContent>
        </Card>
        <Card
          className="cursor-pointer transition-colors hover:border-primary/40"
          onClick={() => setEventFilter(eventFilter === 'none' ? 'all' : 'none')}
        >
          <CardContent className="flex items-center justify-between pt-5 pb-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Ungrouped Photos</p>
              <p className="text-2xl font-bold">{photoCountsByEvent.ungrouped}</p>
              <p className="text-xs text-primary">
                {eventFilter === 'none' ? 'Showing ungrouped (click to reset)' : 'Click to review'}
              </p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Folder className="size-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Event Album Strip */}
      {sortedEvents.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={eventFilter === 'all' ? 'default' : 'outline'}
            onClick={() => setEventFilter('all')}
            className="rounded-full"
          >
            All Events ({galleryItems.length})
          </Button>
          {sortedEvents.map((ev) => {
            const active = eventFilter === ev.id;
            return (
              <div key={ev.id} className="inline-flex items-center">
                <Button
                  size="sm"
                  variant={active ? 'default' : 'outline'}
                  onClick={() => setEventFilter(active ? 'all' : ev.id)}
                  className="rounded-full gap-1.5"
                >
                  {ev.featured && <Sparkles className="size-3 text-amber-400" />}
                  <span className="max-w-[180px] truncate">{ev.title}</span>
                  <Badge variant={active ? 'secondary' : 'outline'} className="ml-0.5 text-[10px]">
                    {photoCountsByEvent[ev.id] || 0}
                  </Badge>
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {/* Search, Filter & View Controls */}
      <Card>
        <CardContent className="pt-5 pb-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search photos by title, description, or event..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-[150px] min-w-0 overflow-hidden [&_[data-slot=select-value]]:truncate">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {CATEGORY_OPTIONS.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={eventFilter} onValueChange={setEventFilter}>
              <SelectTrigger className="w-full md:w-[210px] min-w-0 overflow-hidden [&_[data-slot=select-value]]:truncate">
                <SelectValue placeholder="Event" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Events</SelectItem>
                <SelectItem value="none">Ungrouped Photos</SelectItem>
                {sortedEvents.map((event) => (
                  <SelectItem key={event.id} value={event.id}>
                    {event.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1 self-end md:self-auto rounded-lg border p-1">
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className="h-8 px-2.5"
              >
                <LayoutGrid className="size-4" />
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'table' ? 'default' : 'ghost'}
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                className="h-8 px-2.5"
              >
                <List className="size-4" />
              </Button>
            </div>
          </div>

          {/* Bulk Selection Toolbar */}
          {selectedIds.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/50 px-3 py-2.5">
              <div className="flex items-center gap-2 text-sm font-medium">
                <CheckSquare className="size-4 text-primary" />
                <span>{selectedIds.length} selected</span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs"
                  onClick={() => setSelectedIds([])}
                >
                  Clear
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={bulkEventTarget} onValueChange={setBulkEventTarget}>
                  <SelectTrigger className="h-8 w-[180px] min-w-0 overflow-hidden text-xs [&_[data-slot=select-value]]:truncate">
                    <SelectValue placeholder="Target event" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Event (Ungroup)</SelectItem>
                    {sortedEvents.map((ev) => (
                      <SelectItem key={ev.id} value={ev.id}>
                        {ev.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="outline" className="h-8 text-xs" disabled={bulkBusy} onClick={handleBulkAssignEvent}>
                  Move to Event
                </Button>

                <Select value={bulkCategoryTarget} onValueChange={setBulkCategoryTarget}>
                  <SelectTrigger className="h-8 w-[120px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="outline" className="h-8 text-xs" disabled={bulkBusy} onClick={handleBulkChangeCategory}>
                  Set Category
                </Button>

                <Button size="sm" variant="destructive" className="h-8 text-xs gap-1" disabled={bulkBusy} onClick={handleBulkDelete}>
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Visual Grid View */}
      {viewMode === 'grid' ? (
        filteredItems.length === 0 ? (
          <Card>
            <CardContent className="flex h-48 flex-col items-center justify-center gap-3 text-center">
              <ImageIcon className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No photos match the current filters.</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => openBatchDialog()}>
                  Batch Upload
                </Button>
                <Button size="sm" onClick={() => openCreatePhoto()}>
                  Add Photo
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
              <button type="button" onClick={toggleSelectAll} className="hover:text-foreground font-medium cursor-pointer">
                {allFilteredSelected ? 'Deselect all visible' : `Select all ${filteredItems.length} visible`}
              </button>
              <span>Showing {filteredItems.length} photo(s)</span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredItems.map((item) => {
                const eid = getItemEventId(item);
                const eventName =
                  typeof item.eventId === 'object' ? item.eventId?.title : eventLookup[eid]?.title;
                const isSelected = selectedIds.includes(item.id);
                return (
                  <Card key={item.id} className={`overflow-hidden transition-all ${isSelected ? 'ring-2 ring-primary' : ''}`}>
                    <div className="relative aspect-[4/3] bg-muted">
                      {item.imageUrl ? (
                        <img
                          src={optimizeImageUrl(item.imageUrl, { width: 480 })}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ImageIcon className="size-8 text-muted-foreground" />
                        </div>
                      )}
                      <div className="absolute left-2.5 top-2.5 rounded bg-background/90 p-1 shadow-xs">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSelectOne(item.id)}
                          aria-label={`Select ${item.title}`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(item)}
                        aria-label={item.featured ? 'Unmark featured' : 'Mark featured'}
                        className={`absolute right-2.5 top-2.5 rounded-full p-1.5 shadow-xs transition-colors cursor-pointer ${
                          item.featured
                            ? 'bg-amber-500 text-white'
                            : 'bg-background/90 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <Star className={`size-3.5 ${item.featured ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                    <CardContent className="flex flex-col gap-2 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-sm">{item.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {eventName || 'Ungrouped'}
                          </p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-7 shrink-0">
                              <MoreHorizontal className="size-4" />
                              <span className="sr-only">Actions</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditPhoto(item)}>
                              <Pencil className="mr-2 size-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDeletePhoto(item)} className="text-destructive">
                              <Trash2 className="mr-2 size-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <Badge variant="outline" className="capitalize text-[11px]">
                          {normalizeCategory(item.category)}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground">
                          {formatShortDate(item.uploadedAt || item.createdAt)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )
      ) : (
        /* Table View */
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40px]">
                    <Checkbox
                      checked={allFilteredSelected}
                      onCheckedChange={toggleSelectAll}
                      aria-label="Select all photos"
                    />
                  </TableHead>
                  <TableHead>Photo</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="hidden md:table-cell">Event</TableHead>
                  <TableHead className="hidden sm:table-cell">Featured</TableHead>
                  <TableHead className="hidden lg:table-cell">Uploaded</TableHead>
                  <TableHead className="w-[50px]"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                      No photos found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredItems.map((item) => {
                    const eid = getItemEventId(item);
                    const eventName =
                      typeof item.eventId === 'object' ? item.eventId?.title : eventLookup[eid]?.title;
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedIds.includes(item.id)}
                            onCheckedChange={() => toggleSelectOne(item.id)}
                            aria-label={`Select ${item.title}`}
                          />
                        </TableCell>
                        <TableCell>
                          {item.imageUrl ? (
                            <img
                              src={optimizeImageUrl(item.imageUrl, { width: 120 })}
                              alt={item.title}
                              loading="lazy"
                              decoding="async"
                              className="size-12 object-cover rounded"
                            />
                          ) : (
                            <div className="size-12 bg-muted rounded flex items-center justify-center">
                              <ImageIcon className="size-5 text-muted-foreground" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">{item.title}</p>
                          {item.description && (
                            <p className="text-xs text-muted-foreground line-clamp-1 max-w-[200px]">
                              {item.description}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {normalizeCategory(item.category)}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {eid ? (
                            <span className="text-sm">{eventName || 'Event'}</span>
                          ) : (
                            <span className="text-sm text-muted-foreground">Ungrouped</span>
                          )}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => handleToggleFeatured(item)}
                            aria-label={item.featured ? 'Unmark featured' : 'Mark featured'}
                            className="size-8"
                          >
                            <Star
                              className={`size-4 ${
                                item.featured ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground'
                              }`}
                            />
                          </Button>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-muted-foreground">
                          {formatShortDate(item.uploadedAt || item.createdAt)}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-8">
                                <MoreHorizontal className="size-4" />
                                <span className="sr-only">Actions</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEditPhoto(item)}>
                                <Pencil className="mr-2 size-4" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDeletePhoto(item)} className="text-destructive">
                                <Trash2 className="mr-2 size-4" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Add / Edit Single Photo Dialog */}
      <Dialog open={photoDialogOpen} onOpenChange={setPhotoDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPhoto ? 'Edit Photo' : 'Add Photo'}</DialogTitle>
            <DialogDescription>
              {editingPhoto ? 'Update photo details below.' : 'Add a new photo to the gallery.'}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2 min-w-0">
            <div className="flex flex-col gap-2 min-w-0">
              <Label>Title</Label>
              <Input
                value={photoFormData.title}
                onChange={(e) => setPhotoFormData((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Photo title"
              />
            </div>
            <AdminImageUploadField
              id="photo-image"
              label="Photo"
              folder="cpccu/gallery"
              value={photoFormData.imageUrl}
              onChange={(url) => setPhotoFormData((prev) => ({ ...prev, imageUrl: url }))}
            />
            <div className="flex flex-col gap-2 min-w-0">
              <Label>Description</Label>
              <Textarea
                value={photoFormData.description}
                onChange={(e) => setPhotoFormData((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Optional photo description"
                rows={2}
              />
            </div>
            <div className="flex flex-col gap-2 min-w-0">
              <Label>Event Album</Label>
              <Select
                value={photoFormData.eventId || 'none'}
                onValueChange={(v) => setPhotoFormData((prev) => ({ ...prev, eventId: v === 'none' ? null : v }))}
              >
                <SelectTrigger className="w-full min-w-0 overflow-hidden [&_[data-slot=select-value]]:truncate">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Event</SelectItem>
                  {sortedEvents.map((event) => (
                    <SelectItem key={event.id} value={event.id}>{event.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2 min-w-0">
                <Label>Category</Label>
                <Select
                  value={photoFormData.category}
                  onValueChange={(v) => setPhotoFormData((prev) => ({ ...prev, category: v }))}
                >
                  <SelectTrigger className="w-full min-w-0 overflow-hidden [&_[data-slot=select-value]]:truncate">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2 min-w-0">
                <Label htmlFor="photo-order">Display Order</Label>
                <Input
                  id="photo-order"
                  type="number"
                  value={photoFormData.order}
                  onChange={(e) => setPhotoFormData((prev) => ({ ...prev, order: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3 py-2.5">
              <div>
                <Label htmlFor="photo-featured" className="font-medium">Featured Photo</Label>
                <p className="text-xs text-muted-foreground">Highlight this photo across gallery features.</p>
              </div>
              <Switch
                id="photo-featured"
                checked={photoFormData.featured}
                onCheckedChange={(checked) => setPhotoFormData((prev) => ({ ...prev, featured: checked }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPhotoDialogOpen(false)} disabled={savingPhoto}>
              Cancel
            </Button>
            <Button
              onClick={handleSavePhoto}
              disabled={savingPhoto || !photoFormData.title.trim() || !photoFormData.imageUrl.trim()}
            >
              {savingPhoto && <Loader2 className="mr-2 size-4 animate-spin" />}
              {editingPhoto ? 'Save Changes' : 'Add Photo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Batch Multi-Photo Upload Dialog */}
      <Dialog open={batchDialogOpen} onOpenChange={(open) => { if (!batchUploading) setBatchDialogOpen(open); }}>
        <DialogContent className="sm:max-w-[660px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Batch Upload Event Photos</DialogTitle>
            <DialogDescription>
              Select multiple images to upload to Cloudinary and attach to a club event in one step.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2 min-w-0">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2 min-w-0">
                <Label>Assign Event Album</Label>
                <Select
                  value={batchEventId || 'none'}
                  onValueChange={(v) => setBatchEventId(v === 'none' ? null : v)}
                  disabled={batchUploading}
                >
                  <SelectTrigger className="w-full min-w-0 overflow-hidden [&_[data-slot=select-value]]:truncate">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Event (Ungrouped)</SelectItem>
                    {sortedEvents.map((event) => (
                      <SelectItem key={event.id} value={event.id}>{event.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2 min-w-0">
                <Label>Category</Label>
                <Select value={batchCategory} onValueChange={setBatchCategory} disabled={batchUploading}>
                  <SelectTrigger className="w-full min-w-0 overflow-hidden [&_[data-slot=select-value]]:truncate">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border px-3 py-2">
              <Label htmlFor="batch-featured" className="text-sm font-medium">
                Mark uploaded photos as Featured
              </Label>
              <Switch
                id="batch-featured"
                checked={batchFeatured}
                onCheckedChange={setBatchFeatured}
                disabled={batchUploading}
              />
            </div>

            <label
              htmlFor={batchUploading ? undefined : 'batch-gallery-files'}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                batchUploading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-primary hover:bg-muted/40'
              }`}
            >
              <Upload className="size-6 text-primary" />
              <div className="text-sm font-medium">Click to select multiple photos</div>
              <p className="text-xs text-muted-foreground">PNG, JPG, WebP supported. Titles are auto-filled and editable below.</p>
              <input
                id="batch-gallery-files"
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={batchUploading}
                onChange={handleSelectBatchFiles}
              />
            </label>

            {batchFiles.length > 0 && (
              <div className="max-h-56 overflow-y-auto space-y-2 rounded-lg border p-2">
                {batchFiles.map((entry) => (
                  <div key={entry.key} className="flex items-center gap-3 rounded-md bg-muted/40 p-2">
                    <img
                      src={entry.previewUrl}
                      alt={entry.title}
                      className="size-11 shrink-0 rounded object-cover"
                    />
                    <Input
                      value={entry.title}
                      disabled={batchUploading}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBatchFiles((prev) =>
                          prev.map((item) => (item.key === entry.key ? { ...item, title: val } : item))
                        );
                      }}
                      placeholder="Photo title"
                      className="h-8 text-sm"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 shrink-0"
                      disabled={batchUploading}
                      onClick={() => removeBatchFile(entry.key)}
                      aria-label="Remove queued photo"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {batchUploading && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Uploading to Cloudinary...</span>
                  <span>{batchProgress.done} / {batchProgress.total}</span>
                </div>
                <Progress value={batchProgress.total ? (batchProgress.done / batchProgress.total) * 100 : 0} />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchDialogOpen(false)} disabled={batchUploading}>
              Cancel
            </Button>
            <Button onClick={handleBatchUploadSubmit} disabled={batchUploading || batchFiles.length === 0}>
              {batchUploading && <Loader2 className="mr-2 size-4 animate-spin" />}
              Upload {batchFiles.length > 0 ? `${batchFiles.length} Photo(s)` : 'Photos'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage Gallery Events Dialog */}
      <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
        <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Gallery Events</DialogTitle>
            <DialogDescription>Create, highlight, and organize club event albums.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            {editingEventItem && (
              <div className="flex items-center justify-between rounded-md border bg-muted/50 px-3 py-2 text-xs">
                <span>Editing event: <strong>{editingEventItem.title}</strong></span>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={resetEventForm}>
                  Switch to New Event
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-2 sm:col-span-2">
                <Label htmlFor="eventTitle">Event Title</Label>
                <Input
                  id="eventTitle"
                  value={eventFormData.title}
                  onChange={(e) => setEventFormData((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Annual Meetup 2026"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="eventDate">Event Date</Label>
                <Input
                  id="eventDate"
                  type="date"
                  value={eventFormData.eventDate}
                  onChange={(e) => setEventFormData((prev) => ({ ...prev, eventDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="eventDescription">Description</Label>
              <Textarea
                id="eventDescription"
                value={eventFormData.description}
                onChange={(e) => setEventFormData((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Brief description shown under the event heading on /gallery"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                <Label htmlFor="event-featured" className="text-sm font-medium">
                  Featured Event Badge
                </Label>
                <Switch
                  id="event-featured"
                  checked={eventFormData.featured}
                  onCheckedChange={(checked) => setEventFormData((prev) => ({ ...prev, featured: checked }))}
                />
              </div>
              <div className="flex items-center gap-3 rounded-lg border px-3 py-2">
                <Label htmlFor="event-order" className="text-sm font-medium whitespace-nowrap">
                  Sort Order
                </Label>
                <Input
                  id="event-order"
                  type="number"
                  value={eventFormData.order}
                  onChange={(e) => setEventFormData((prev) => ({ ...prev, order: e.target.value }))}
                  className="h-8"
                />
              </div>
            </div>

            <div className="border-t pt-4 max-h-64 overflow-y-auto">
              <h3 className="text-sm font-semibold mb-2">Existing Events ({sortedEvents.length})</h3>
              {sortedEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No events created yet.</p>
              ) : (
                <div className="space-y-2">
                  {sortedEvents.map((event) => {
                    const count = photoCountsByEvent[event.id] || 0;
                    return (
                      <div key={event.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 p-2.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-medium text-sm">{event.title}</p>
                            {event.featured && (
                              <Badge variant="secondary" className="text-[10px]">Featured</Badge>
                            )}
                            <Badge variant="outline" className="text-[10px]">{count} photos</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{formatShortDate(event.eventDate)}</p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Batch upload to this event"
                            onClick={() => {
                              setEventDialogOpen(false);
                              openBatchDialog(event.id);
                            }}
                          >
                            <ImagePlus className="size-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEditEventItem(event)}>
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => handleDeleteEventItem(event)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEventDialogOpen(false)}>Close</Button>
            <Button onClick={handleSaveEvent} disabled={savingEvent || !eventFormData.title.trim()}>
              {savingEvent && <Loader2 className="mr-2 size-4 animate-spin" />}
              {editingEventItem ? 'Update Event' : 'Create Event'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Event Confirmation */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="z-[60]">
          <DialogHeader>
            <DialogTitle>Delete Event</DialogTitle>
            <DialogDescription>
              Remove "{eventToDelete?.title}"?
              {(photoCountsByEvent[eventToDelete?.id] || 0) > 0
                ? ` This event currently has ${photoCountsByEvent[eventToDelete?.id]} linked photo(s) which will become ungrouped.`
                : ' This action cannot be undone.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDeleteEvent}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
