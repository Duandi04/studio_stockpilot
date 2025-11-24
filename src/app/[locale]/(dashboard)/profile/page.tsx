
'use client';

import { useContext, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserContext } from '@/context/user-context';
import { PageHeader } from '@/components/page-header';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useFirestore } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

const profileSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const t = useTranslations("ProfilePage");
  const { currentUser } = useContext(UserContext);
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: currentUser?.firstName || '',
      lastName: currentUser?.lastName || '',
      email: currentUser?.email || '',
    },
  });

  const getInitials = () => {
    if (currentUser?.firstName && currentUser?.lastName) {
        return `${currentUser.firstName.charAt(0)}${currentUser.lastName.charAt(0)}`.toUpperCase();
    }
    if (currentUser?.firstName) {
        return currentUser.firstName.charAt(0).toUpperCase();
    }
    if (currentUser?.email) {
        return currentUser.email.charAt(0).toUpperCase();
    }
    return 'U';
  }

  const onSubmit = async (data: ProfileFormData) => {
    if (!currentUser || !firestore) {
      toast({
        variant: 'destructive',
        title: t('toast_error_title'),
        description: t('toast_auth_error_desc'),
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const userDocRef = doc(firestore, 'users', currentUser.id);

      await updateDoc(userDocRef, {
        firstName: data.firstName,
        lastName: data.lastName,
      });

      toast({
        title: t('toast_success_title'),
        description: t('toast_success_desc'),
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast_failed_title'),
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
      />
      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('card_title')}</CardTitle>
              <CardDescription>
                {t('card_desc')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <FormItem className="flex items-center gap-6">
                    <Avatar className="h-20 w-20">
                        <AvatarFallback>{getInitials()}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col gap-2">
                        <FormLabel>{t('avatar_label')}</FormLabel>
                        <p className="text-xs text-muted-foreground">{t('avatar_desc')}</p>
                    </div>
                </FormItem>
              <div className="grid sm:grid-cols-2 gap-4">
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
                      <Input {...field} readOnly disabled />
                    </FormControl>
                    <FormMessage />
                    <p className="text-xs text-muted-foreground">
                        {t('email_desc')}
                    </p>
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="border-t px-6 py-4">
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                    {t('save_button')}
                </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </>
  );
}
