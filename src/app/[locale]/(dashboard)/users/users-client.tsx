'use client';

import { useState, useEffect, useMemo, useContext } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth, useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';
import { createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { doc, deleteDoc, setDoc, updateDoc } from 'firebase/firestore';
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';

import { MoreHorizontal, PlusCircle, Trash2, Loader2, Pencil, Eye as EyeIcon, Filter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useTranslations } from 'next-intl';
import { UserContext } from '@/context/user-context';

interface UsersClientProps {
  users: User[];
  currentUser: User;
}

const userSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['Admin', 'Owner', 'Stock Manager']),
});

const userEditSchema = userSchema.omit({ password: true });

type UserFormData = z.infer<typeof userSchema>;
type UserEditFormData = z.infer<typeof userEditSchema>;


function UserForm({ mode = 'add', user, children }: { mode?: 'add' | 'edit', user?: User, children: React.ReactNode }) {
  const t = useTranslations("UsersPage.form");
  const { currentUser } = useContext(UserContext);
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = useFirestore();

  const form = useForm<UserFormData>({
    resolver: zodResolver(mode === 'add' ? userSchema : userEditSchema),
  });

  useEffect(() => {
    if (open) {
        if (mode === 'edit' && user) {
            form.reset({
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
            });
        } else {
            form.reset({
                firstName: '',
                lastName: '',
                email: '',
                password: '',
                role: 'Stock Manager',
            });
        }
    }
  }, [open, mode, user, form]);

  const onSubmit = async (data: UserFormData) => {
    setIsSubmitting(true);
    if (mode === 'add') {
      await handleAddUser(data);
    } else {
      await handleEditUser(data as UserEditFormData);
    }
    setIsSubmitting(false);
  };
  
  const handleAddUser = async (data: UserFormData) => {
    if (!auth || !firestore) {
      toast({ variant: 'destructive', title: t('toast_firebase_error') });
      return;
    }
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        data.email,
        data.password
      );
      const newUser = userCredential.user;

      await setDoc(doc(firestore, 'users', newUser.uid), {
        id: newUser.uid,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        role: data.role,
      });

      toast({
        title: t('toast_add_success_title'),
        description: t('toast_add_success_desc', { email: data.email }),
      });
      setOpen(false);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast_add_error_title'),
        description: error.message,
      });
    }
  }
  
  const handleEditUser = async (data: UserEditFormData) => {
    if (!firestore || !user) {
        toast({ variant: 'destructive', title: t('toast_edit_error_title'), description: t('toast_edit_error_desc') });
        return;
    }
    try {
        const userDocRef = doc(firestore, 'users', user.id);
        await updateDoc(userDocRef, {
            firstName: data.firstName,
            lastName: data.lastName,
            role: data.role,
        });
        toast({ title: t('toast_edit_success_title'), description: t('toast_edit_success_desc') });
        setOpen(false);
    } catch (error: any) {
        toast({ variant: 'destructive', title: t('toast_edit_failed_title'), description: error.message });
    }
  }

  const handlePasswordReset = async () => {
    if (!auth || !user?.email) {
      toast({ variant: 'destructive', title: t('toast_edit_error_title'), description: t('toast_edit_error_desc') });
      return;
    }
    try {
      await sendPasswordResetEmail(auth, user.email);
      toast({
        title: t('toast_password_reset_success_title'),
        description: t('toast_password_reset_success_desc', { email: user.email }),
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast_password_reset_error_title'),
        description: error.message,
      });
    }
  };


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === 'add' ? t('add_title') : t('edit_title')}</DialogTitle>
          <DialogDescription>
            {mode === 'add' ? t('add_desc') : t('edit_desc', { email: user?.email })}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('firstname_label')}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('lastname_label')}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('email_label')}</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} readOnly={mode === 'edit'}/>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {mode === 'add' && (
                <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>{t('password_label')}</FormLabel>
                    <FormControl>
                        <Input type="password" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            )}
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('role_label')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={(currentUser?.role === 'Admin' && user?.role === 'Owner') || user?.id === currentUser?.id}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('role_placeholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Stock Manager">{t('role_manager')}</SelectItem>
                      <SelectItem value="Admin">{t('role_admin')}</SelectItem>
                      {currentUser?.role === 'Owner' && (
                        <SelectItem value="Owner">{t('role_owner')}</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              {mode === 'edit' && (
                <Button type="button" variant="secondary" onClick={handlePasswordReset} className="mr-auto">
                    {t('reset_password_button')}
                </Button>
              )}
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t('cancel_button')}</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                {mode === 'add' ? t('create_button') : t('save_button')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function UserDetailsDialog({ user, children }: { user: User | null; children: React.ReactNode }) {
    const t = useTranslations("UsersPage.details_dialog");
    const [open, setOpen] = useState(false);
    
    if (!user) return null;

    const getInitials = (user: User) => {
        return (user.firstName?.charAt(0) || '') + (user.lastName?.charAt(0) || '') || user.email.charAt(0).toUpperCase();
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('title')}</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col items-center gap-4 pt-4">
                     <Avatar className="h-24 w-24">
                        <AvatarFallback className="text-3xl">{getInitials(user)}</AvatarFallback>
                    </Avatar>
                    <div className="text-center">
                        <h3 className="text-xl font-semibold">{user.firstName} {user.lastName}</h3>
                        <p className="text-muted-foreground">{user.email}</p>
                        <Badge className="mt-2">{user.role}</Badge>
                    </div>
                </div>
                 <div className="text-sm text-muted-foreground space-y-1 mt-4">
                    <p><strong>{t('user_id')}:</strong> <span className="font-mono text-xs">{user.id}</span></p>
                 </div>
                 <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>{t('close_button')}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export function UsersClient({ users, currentUser }: UsersClientProps) {
  const t = useTranslations("UsersPage.list");
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const handleDeleteUser = async () => {
    if (!userToDelete || !firestore) return;
    
    setIsDeleting(true);
    const docRef = doc(firestore, 'users', userToDelete.id);

    deleteDoc(docRef)
      .then(() => {
        toast({
          title: t('toast_delete_success_title'),
          description: t('toast_delete_success_desc', { email: userToDelete.email }),
        });
      })
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => {
        setIsDeleting(false);
        setUserToDelete(null);
      });
  };

  const columns: ColumnDef<User>[] = useMemo(() => [
    {
        id: 'name',
        accessorFn: row => `${row.firstName} ${row.lastName}`,
        header: ({ column }) => (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
            {t('header_name')}
          </Button>
        ),
        cell: ({ row }) => (
            <div className="flex items-center gap-4">
                <Avatar className="h-10 w-10">
                    <AvatarFallback>{(row.original.firstName?.charAt(0) || '') + (row.original.lastName?.charAt(0) || '')}</AvatarFallback>
                </Avatar>
                <span className="font-medium">{row.original.firstName} {row.original.lastName}</span>
            </div>
        )
    },
    {
        accessorKey: 'email',
        header: ({ column }) => (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
            {t('header_email')}
          </Button>
        ),
    },
    {
        accessorKey: 'role',
        header: ({ column }) => (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
            {t('header_role')}
          </Button>
        ),
        cell: ({ row }) => {
            const role = row.original.role;
            return (
                <Badge variant={role === 'Admin' ? 'default' : role === 'Owner' ? 'secondary' : 'outline'}>
                    {role}
                </Badge>
            )
        },
        filterFn: (row, id, value) => {
            return value.includes(row.getValue(id));
        },
    },
    {
        id: 'actions',
        cell: ({ row }) => {
            const user = row.original;
            const isTargetOwner = user.role === 'Owner';
            const isAdmin = currentUser.role === 'Admin';
            const disableActions = user.id === currentUser.id || (isAdmin && isTargetOwner);

            return (
                <div className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          aria-haspopup="true"
                          size="icon"
                          variant="ghost"
                          disabled={disableActions}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">{t('toggle_menu')}</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>{t('actions_label')}</DropdownMenuLabel>
                        <UserDetailsDialog user={user}>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                <EyeIcon className="mr-2 h-4 w-4" />
                                {t('action_view')}
                            </DropdownMenuItem>
                        </UserDetailsDialog>
                        <UserForm mode="edit" user={user}>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                <Pencil className="mr-2 h-4 w-4" />
                                {t('action_edit')}
                            </DropdownMenuItem>
                        </UserForm>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => setUserToDelete(user)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          {t('action_delete')}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            )
        }
    }
  ], [currentUser, t]);

  const table = useReactTable({
    data: users,
    columns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>
            {t('description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between py-4">
            <Input
              placeholder={t('search_placeholder')}
              value={globalFilter ?? ''}
              onChange={(event) => setGlobalFilter(event.target.value)}
              className="max-w-sm"
            />
            <div className="flex items-center gap-2">
                <UserForm mode="add">
                    <Button size="sm" className="h-9 gap-1">
                        <PlusCircle className="h-3.5 w-3.5" />
                        <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                            {t('add_user_button')}
                        </span>
                    </Button>
                </UserForm>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="ml-auto">
                        <Filter className="mr-2 h-4 w-4" /> {t('filter_role_button')}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuCheckboxItem
                        checked={!table.getColumn('role')?.getFilterValue()}
                        onCheckedChange={() => table.getColumn('role')?.setFilterValue(undefined)}
                        >
                        {t('filter_all')}
                        </DropdownMenuCheckboxItem>
                        {['Admin', 'Owner', 'Stock Manager'].map(role => (
                            <DropdownMenuCheckboxItem
                                key={role}
                                checked={(table.getColumn('role')?.getFilterValue() as string[])?.includes(role)}
                                onCheckedChange={(checked) => {
                                    const currentFilter = (table.getColumn('role')?.getFilterValue() as string[]) || [];
                                    if (checked) {
                                        table.getColumn('role')?.setFilterValue([...currentFilter, role]);
                                    } else {
                                        table.getColumn('role')?.setFilterValue(currentFilter.filter(r => r !== role));
                                    }
                                }}
                            >
                                {role}
                            </DropdownMenuCheckboxItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                    >
                      {t('no_results')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-end space-x-2 py-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              {t('prev_button')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              {t('next_button')}
            </Button>
          </div>
        </CardContent>
      </Card>
      <AlertDialog
        open={!!userToDelete}
        onOpenChange={(open) => !open && setUserToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('delete_dialog_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('delete_dialog_desc', { email: userToDelete?.email })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('delete_dialog_cancel')}</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={handleDeleteUser}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('delete_dialog_confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

    