# Personal CMS

A modern, full-featured personal content management system built with Next.js, Supabase, and shadcn/ui. Perfect for managing personal projects and content.

## 📸 Preview


![Dashboard](public/photo2.png)

![Dashboard](public/photo3.png)

![Dashboard](public/photo1.png)

## 🚀 Features

### Core Features
- **Authentication**: Secure password-based authentication with Supabase
- **Dashboard**: Overview of all your content and statistics
- **Projects Management**: Track and manage personal projects with:
  - Multiple images per project
  - Status tracking (draft, published, archived)
  - Technology tags
  - Featured projects
  - Links (website, GitHub, case study)
  - Problem/solution descriptions
  - Features and roles tracking

- **Photos**: the dashboard's **Sync photos** button copies the Lightroom `Website` album to the photo gallery; photos are managed only in Lightroom
- **Content Management**: Manage various content types
- **Media Library**: Centralized media management
- **Pages**: Create and manage custom pages
- **Analytics**: Track your content performance
- **Tags**: Organize content with tags

### Technical Features
- **Next.js 15** with App Router
- **Supabase** for database and authentication
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **shadcn/ui** components
- **Server Actions** for data mutations
- **Row Level Security (RLS)** for data protection
- **Responsive Design** - works on all devices
- **Dark Mode** support

## 📋 Prerequisites

Before you begin, ensure you have:

- **Node.js** 18+ installed
- **pnpm** package manager (recommended) or npm/yarn
- A **Supabase** account (free tier works)

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd rashodkorala-cms
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Set Up Supabase

1. Create a new project at [Supabase](https://supabase.com/dashboard)
2. Go to **Settings** → **API** to get your credentials
3. Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
```

### 4. Set Up Database

Create your required tables, RLS policies, and functions directly in Supabase (via SQL editor, migrations, or your preferred infrastructure workflow).

See the detailed setup guides:
- [Projects Setup Guide](./PROJECTS_SETUP.md)

### 5. Set Up Storage Buckets

Create these **public** buckets in Supabase Dashboard → Storage (names must match exactly):

| Bucket | Used for |
|--------|----------|
| **media** | CMS media library, blog/case-study inline images |
| **blogs-mdx** | Blog markdown files (`mdx_path` in `blogs`) |
| **blogs-media** | Blog post media uploads |
| **case-studies-mdx** | Case study MDX files (`mdx_path` in `case_studies`) |
| **case-studies-media** | Case study cover/gallery uploads |

Legacy buckets **photos** or **case-studies** (single combined bucket) are not referenced by this codebase; remove them in the dashboard if you still have them and no longer need the files.

### 6. Run the Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📚 Documentation

### Setup Guides
- [Projects Setup](./PROJECTS_SETUP.md) - Setting up the projects feature

### Database Schema

The CMS uses the following main tables:

- **projects**: Personal projects with images, status, progress, etc.

All tables include:
- Row Level Security (RLS) enabled
- User-specific data isolation
- Automatic timestamps (created_at, updated_at)

## 🎯 Usage

### Creating a Project

1. Navigate to **Projects** in the sidebar
2. Click **New Project**
3. Fill in project details manually:
   - Title, subtitle, category
   - Problem and solution descriptions
   - Features and technology stack
   - Upload multiple images
   - Add links (live URL, GitHub, case study)
   - Add roles
   - Mark as featured
4. Click **Create Project**

## 🏗️ Project Structure

```
├── app/
│   ├── api/              # API routes
│   │   ├── case-studies/ # Case study template download
│   │   └── projects/     # Published projects
│   ├── auth/             # Authentication pages
│   ├── protected/         # Protected routes (CMS)
│   │   ├── dashboard/    # Dashboard page
│   │   ├── projects/     # Projects management
│   │   └── ...
│   └── layout.tsx        # Root layout
├── components/
│   ├── projects/         # Project-related components
│   └── ui/               # shadcn/ui components
├── lib/
│   ├── actions/          # Server actions
│   ├── supabase/         # Supabase client setup
│   ├── types/            # TypeScript types
│   └── utils/            # Utility functions
└── README.md
```

## 🔒 Security

- **Row Level Security (RLS)**: All database tables have RLS enabled
- **User Isolation**: Users can only access their own data
- **Authentication Required**: All CMS routes are protected
- **Environment Variables**: Sensitive keys stored in `.env.local`
- **No Indexing**: Site is configured to not be indexed by search engines

## 🎨 Customization

### Styling

The project uses Tailwind CSS and shadcn/ui. To customize:

1. Edit `tailwind.config.ts` for theme customization
2. Modify `app/globals.css` for global styles
3. Update component styles in `components/`

### Adding New Features

1. Create or update your database schema in Supabase
2. Add TypeScript types in `lib/types/`
3. Create server actions in `lib/actions/`
4. Build UI components in `components/`
5. Add routes in `app/protected/`

## 🚀 Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. Deploy!

### Environment Variables

Required:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

## 📝 Scripts

```bash
# Development
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Lint code
pnpm lint
```

## 🤝 Contributing

This is a personal CMS template. Feel free to:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🆘 Troubleshooting

### Database Errors

- Ensure RLS policies are set up correctly
- Check that user_id is properly set in all queries
- Verify table schemas match what the app expects

### Storage Errors

- Verify storage buckets exist
- Check bucket policies allow uploads
- Ensure bucket is set to public

### Authentication Issues

- Verify Supabase credentials in `.env.local`
- Check Supabase project is active
- Ensure email confirmation is configured (if required)

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [shadcn/ui Documentation](https://ui.shadcn.com)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org)
- Database and Auth by [Supabase](https://supabase.com)
- UI Components by [shadcn/ui](https://ui.shadcn.com)
- Icons by [Tabler Icons](https://tabler.io/icons)

## 📧 Support

For issues and questions:
1. Check the documentation files in the repository
2. Review the setup guides
3. Open an issue on GitHub

---

**Note**: This CMS is configured to not be indexed by search engines. All pages include `noindex` meta tags and robots.txt disallows all crawlers.
