/**
 * @file Loading Page
 * @description Skeleton loading state for the home page
 */

export default function Loading() {
  return (
    <div className="min-h-screen bg-white dark:bg-black">
      {/* Header Skeleton */}
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-black sticky top-0 z-40">
        <div className="container mx-auto px-4 py-6 sm:py-8">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="h-10 w-48 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
              <div className="h-4 w-64 bg-gray-200 dark:bg-gray-800 rounded animate-pulse mt-2" />
            </div>
            <div className="w-40 h-10 bg-gray-200 dark:bg-gray-800 rounded animate-pulse ml-4" />
          </div>
        </div>
      </header>

      {/* Main Content Skeleton */}
      <main className="container mx-auto px-4 py-8 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-6 space-y-4 animate-pulse"
            >
              <div className="h-6 bg-gray-200 dark:bg-gray-800 rounded w-3/4" />
              <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-full" />
              <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-5/6" />
              <div className="flex gap-2 mt-4">
                <div className="h-8 bg-gray-200 dark:bg-gray-800 rounded w-16" />
                <div className="h-8 bg-gray-200 dark:bg-gray-800 rounded w-16" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
