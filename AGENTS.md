# DSA Tracker - AGENTS.md

## PROJECT OVERVIEW

**DSA Tracker** is a Next.js web application for tracking LeetCode problem-solving progress with curriculum-based learning paths, topic tracking, and data visualization features.

## QUICK START COMMANDS

### Install & Run
```bash
# Clone and install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Run linting
npm run lint

# Type check
npm run typecheck
```

## CORE FEATURES

### My Topics (`/my-topics`)
- **Toggling**: Click topic cards to mark learned/unlearned
- **Display**: Grid of 36 topics with problem counts
- **Status**: Learned (green checkmark) vs Unlearned (gray)
- **Save**: Automatically saves to database
- **Navigation**: Stuck bottom bar with "View My Problems →"

### Sorted Problems (`/curriculum/sorted`)
- **Two Column Layout**: Fixed topic sidebar + scrollable problem list
- **Topic Filter**: Click to scroll to topic sections
- **Problem Details**: Title, difficulty, importance, acceptance rate
- **Unlock Logic**: Click-only access for unlocked problems
- **Performance**: IntersectionObserver prevents rendering frozen pages

### Dashboard (`/dashboard`)
- **Navigation Hub**: Main overview page with multiple widgets
- **Recommended Problems**: Personalized Core problems based on learned topics
- **Progress Tracking**: Statistics on solved/unlocked problems
- **Responsive Design**: Works on desktop and mobile

### Sidebar Navigation
- **My Topics**: Topic selection interface
- **Problems**: Filtered problem list (current: Sorted Problems)
- **Topics**: Topic hierarchy view
- **Bookmarks**: Saved problems collection

## KEY CONFIGURATION

### Database (Supabase)
- **URL**: `NEXT_PUBLIC_SUPABASE_URL`
- **Anon Key**: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Tables**: profiles, user_progress, leetcode_problems, etc.
- **Migration**: Run `scripts/add_learned_topics_column.sql` to add `profiles.learned_topics TEXT[] column`

### File Structure
```
src/lib/db/                    # Database functions
  ├── index.ts              # Exported db functions
  └── schema.sql            # Database schema

src/lib/curriculum/          # Curriculum data
  ├── problems-summary.json # Topic breakdown (36 topics)
  └── problems-sorted.json  # All 3,977 problems with prerequisites

src/app/                     # Pages
  ├── my-topics/             # Topic selection (Section 3)
  ├── curriculum/            # Problem listing
  │   └── sorted/            # Sorted problems (Section 4)
  └── dashboard/             # Dashboard (Section 5)

src/components/layout/       # Navigation components
  └── Sidebar.tsx          # Navigation sidebar
```

### User Flow
1. **First Login**: Redirect to Onboarding Hero
2. **Select Topics**: Mark learned topics on `/my-topics` page
3. **View Problems**: See unlocked/solved problems on `/curriculum/sorted`
4. **Track Progress**: Monitor progress on Dashboard
5. **Continue Learning**: Add topics, solve problems, update progress

## DEVELOPMENT TASKS SUMMARY

### ✅ COMPLETED

1. **SQL Migration**: Created `scripts/add_learned_topics_column.sql`
2. **Data Layer**: Verified `getLearnedTopics()` and `toggleLearnedTopic()` in `db/index.ts`
3. **Dashboard Widget**: Replaced complex dashboard with "Recommended Problems" from Section 5
4. **Sidebar Navigation**: Added `/curriculum/topics` link
5. **Problems JSON**: Created initial sample file, ready for full regeneration

### 🔄 IN PROGRESS

1. **My Topics Page Fix**: Resolving syntax error in file (confirmed syntax OK)
2. **Data Regeneration**: Ready to run `node scripts/add-prerequisites.mjs` for full JSON

### 🟡 READY TO START

1. **Run Database Migration**: Execute SQL to add `learned_topics TEXT[]` column
2. **Regenerate Problems JSON**: Create full 3,977 problem file with prerequisites
3. **Verify Sorted Page**: Test problem loading and unlock logic
4. **Final Testing**: Run build, lint, typecheck

## SPECIFIC COMMANDS TO REMEMBER

### After Database Migration
```bash
# Regenerate full problems JSON with proper prerequisites
node scripts/add-prerequisites.mjs

# Save after migration
# Then proceed with app verification
```

### Feature Verification
```bash
# Run build to check for issues
npm run build

# Run linting to ensure code quality
npm run lint

# Type check for TypeScript correctness
npm run typecheck
```

## TROUBLESHOOTING

### Common Issues

1. **Database Column Missing**
   - Run: `psql -f scripts/add_learned_topics_column.sql`
   - Add `learned_topics TEXT[] DEFAULT '{}'` to profiles table

2. **Problems JSON Not Formatted**
   - Run the regeneration script: `node scripts/add-prerequisites.mjs`
   - Ensure it outputs properly formatted JSON file

3. **Dashboard Not Showing Data**
   - Check API endpoints: `/api/leetcode/progress?userId=...`
   - Verify `getLearnedTopics()` function is returning data correctly

4. **Sidebar Navigation Issues**
   - Verify all 4 required links exist in `/components/layout/Sidebar.tsx`
   - Check `/curriculum/topics` page exists if added

### Debugging Scripts

**Data Migration:**
```bash
# View SQL migration script
cat scripts/add_learned_topics_column.sql

# Regenerate full problems data with prerequisites
node scripts/add-prerequisites.mjs
```

**Development Setup:**
```bash
# Create .env file from .env.example
cp .env.example .env.local

# Set environment variables for testing
export NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
export NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## NOTES & RESTRICTIONS

### Per Prompt Requirements

1. **No New npm Packages**: Only use existing dependencies from package.json
2. **Inline Styles**: Use `style={{}}` instead of Tailwind classes
3. **Variable Colors**: Use CSS variables (e.g., `var(--color-text-primary)`) instead of hex values
4. **Hover Effects**: Implement with `onMouseEnter/onMouseLeave`
5. **SVG Icons**: Inline SVG, no icon libraries
6. **No Virtual Scroll Libraries**: Performance optimization via IntersectionObserver (Section 4.8)

### Application-Specific

1. **Auth System**: Do not modify login, signup, logout functionality
2. **Streak Calculation**: Leave existing streak logic untouched
3. **Admin Pages**: Do not modify admin functionality
4. **Weekly Reports/Digest**: Do not modify existing report features
5. **Bookmarks**: Leave bookmark functionality unchanged
6. **WebToon Theme**: Do not modify CSS styling tokens

## LEARNING PATH LEGEND

### Topic Status Colors

**Left Panel (Topics):**
- Green dot = Learned topic
- Gray dot = Unlearned topic

**Topic Section Headers (Main List):**
- ✅ Unlocked (Green "Unlocked" badge)
- 🔒 Locked (Gray "Locked" badge)

**Problem Rows:**
- ✅ Solved (Green checkmark, strikethrough)
- 🔒 Locked (Gray padlock, tooltop shows missing prerequisites)
- ➡️ Unlocked (Circle icon, clickable)

### Problem Importance Indicators

**Header Bar:** `{CoreCount} Core problems`

**Row-level Indicators:**
- 🟢 Core (Green border)
- 🟡 Practice (Yellow border)  
- 🟠 Optional (Gray border)

### Navigation Path

```
Dashboard (/dashboard) → My Topics (/my-topics) → Sorted Problems (/curriculum/sorted)
           ↑                       ↑                        ↑
     Overview Page           Topic Selection         Filtered Problem List
```

## SYSTEM LIMITATIONS

### File Structure Constraints

1. **Single Prereq File**: All prerequisites in single `problems-sorted.json`
2. **No Virtual Scroll**: Use IntersectionObserver for performance
3. **Static File Size**: Kept JSON under 1MB for client-side loading

### Performance Considerations

1. **IntersectionObserver**: Only renders visible sections
2. **Client-side Filtering**: All filtering done in JavaScript
3. **Efficient State Management**: React sets for O(1) lookups

## FUTURE EXTENSIONS (Out of Scope)

1. **Advanced Search**: Full-text search across problem descriptions
2. **Analytics Dashboard**: Deeper insights into learning patterns
3. **Progress Predictions**: Estimate time to complete topics
4. **Mobile-First**: Fully responsive design optimization
5. **Export Features**: Export progress to PDF/CSV formats

## QUICK REFERENCE

### Most Used Commands

```bash
# Development
npm run dev

# Production Build
npm run build

# Testing & Quality
npm test
npm run lint
npm run typecheck

# Database Migration
# Run: scripts/add_learned_topics_column.sql in Supabase SQL editor

# Data Regeneration  
# Run: node scripts/add-prerequisites.mjs
```

### Key File Locations

- **Main App**: `src/app/
- **Database**: `src/lib/db/index.ts`
- **Components**: `src/components/
- **Scripts**: `scripts/
- **Configuration**: package.json, next.config.ts

This document provides the essential context for future OpenCode sessions to efficiently work on the DSA Tracker project while avoiding common pitfalls and following the established patterns and requirements.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
