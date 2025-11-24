import {createSharedPathnamesNavigation} from 'next-intl/navigation';
 
export const locales = ['en', 'id', 'ja', 'zh-CN'] as const;
 
export const {Link, redirect, usePathname, useRouter} =
  createSharedPathnamesNavigation({locales});

    