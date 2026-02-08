import { useEffect, useState, useMemo } from 'react';
import { useTournaments } from '@/hooks/useTournaments';
import { TournamentCard } from '@/components/TournamentCard';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Trophy, Plus, LayoutGrid, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { TournamentFilters } from '@/components/TournamentFilters';
import { RecentWinners } from '@/components/RecentWinners';
import { TournamentStats } from '@/components/TournamentStats';
import { CalendarView } from '@/components/CalendarView';
import { useToast } from '@/hooks/use-toast';

const ITEMS_PER_PAGE = 9;

const Tournaments = () => {
  const { data: tournaments, isLoading } = useTournaments();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('date-asc');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'calendar'>('grid');
  const [currentPage, setCurrentPage] = useState(1);

  // Real-time participant count updates
  useEffect(() => {
    const channel = supabase
      .channel('tournaments-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'tournaments'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['tournaments'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  // Filter, Sort, and Search Logic
  const filteredTournaments = useMemo(() => {
    if (!tournaments) return [];

    let filtered = [...tournaments];

    // Search
    if (searchQuery) {
      filtered = filtered.filter(t =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Category Filter (based on tournament name patterns)
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(t => {
        const name = t.name.toLowerCase();
        switch (selectedCategory) {
          case 'weekly':
            return name.includes('weekly') || name.includes('sunday');
          case 'championship':
            return name.includes('championship') || name.includes('champion');
          case 'special':
            return name.includes('special') || name.includes('event');
          case 'amateur':
            return name.includes('amateur') || name.includes('beginner');
          case 'pro':
            return name.includes('pro') || name.includes('professional');
          default:
            return true;
        }
      });
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        case 'date-desc':
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        case 'participants-desc':
          return (b.current_participants || 0) - (a.current_participants || 0);
        case 'participants-asc':
          return (a.current_participants || 0) - (b.current_participants || 0);
        case 'spots-asc':
          const spotsA = a.max_participants - (a.current_participants || 0);
          const spotsB = b.max_participants - (b.current_participants || 0);
          return spotsA - spotsB;
        default:
          return 0;
      }
    });

    return filtered;
  }, [tournaments, searchQuery, sortBy, selectedCategory]);

  // Separate upcoming and past tournaments
  const upcomingTournaments = filteredTournaments.filter(
    t => t.status === 'upcoming' || t.status === 'active'
  );
  
  const pastTournaments = filteredTournaments.filter(
    t => t.status === 'completed'
  );

  // Pagination for past tournaments
  const totalPastPages = Math.ceil(pastTournaments.length / ITEMS_PER_PAGE);
  const paginatedPastTournaments = pastTournaments.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Active filters count
  const activeFiltersCount = 
    (searchQuery ? 1 : 0) + 
    (selectedCategory !== 'all' ? 1 : 0) + 
    (sortBy !== 'date-asc' ? 1 : 0);

  const handleClearFilters = () => {
    setSearchQuery('');
    setSortBy('date-asc');
    setSelectedCategory('all');
    setCurrentPage(1);
    toast({ title: 'Filters cleared' });
  };

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4">
        {/* Hero Section with Animation */}
        <div className="text-center mb-12 hero-section">
          <div className="flex items-center justify-center gap-3 mb-4 animate-fade-in">
            <Trophy className="h-12 w-12 text-primary animate-pulse" />
            <h1 className="text-5xl font-bold text-glow">Godfather 8-Ball Clash</h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto animate-fade-in" style={{ animationDelay: '0.1s' }}>
            Every Sunday at 3:00 PM. Battle for glory and prizes in our weekly 8-ball pool tournament!
          </p>
          
          {/* Enhanced Prize Pool Display */}
          <div className="mt-6 p-8 bg-gradient-to-br from-card via-card to-primary/5 rounded-lg inline-block border border-primary/20 shadow-lg hover-lift animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <h3 className="text-2xl font-bold mb-4 text-primary">💰 Total Prize Pool: R800</h3>
            <div className="flex gap-8 text-center">
              <div className="relative group">
                <div className="absolute inset-0 bg-primary/20 blur-xl group-hover:blur-2xl transition-all"></div>
                <div className="relative">
                  <p className="text-4xl font-bold text-primary mb-1">🥇</p>
                  <p className="text-3xl font-bold text-primary">R500</p>
                  <p className="text-sm text-muted-foreground">1st Place</p>
                </div>
              </div>
              <div className="relative group">
                <div className="absolute inset-0 bg-secondary/20 blur-xl group-hover:blur-2xl transition-all"></div>
                <div className="relative">
                  <p className="text-4xl font-bold mb-1">🥈</p>
                  <p className="text-3xl font-bold text-secondary">R200</p>
                  <p className="text-sm text-muted-foreground">2nd Place</p>
                </div>
              </div>
              <div className="relative group">
                <div className="absolute inset-0 bg-accent/20 blur-xl group-hover:blur-2xl transition-all"></div>
                <div className="relative">
                  <p className="text-4xl font-bold mb-1">🥉</p>
                  <p className="text-3xl font-bold text-accent">R100</p>
                  <p className="text-sm text-muted-foreground">3rd Place</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tournament Statistics */}
        <TournamentStats />

        {/* Recent Winners Spotlight */}
        <div className="mb-8">
          <RecentWinners />
        </div>

        {/* Admin Actions */}
        {isAdmin && (
          <div className="mb-8 flex justify-end gap-4">
            <Button onClick={() => navigate('/admin/dashboard')}>
              Admin Dashboard
            </Button>
            <Button onClick={() => navigate('/admin/tournaments/create')}>
              <Plus className="mr-2 h-4 w-4" />
              Create Tournament
            </Button>
          </div>
        )}

        {/* Filters and View Toggle */}
        <div className="mb-8 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-3xl font-bold">Browse Tournaments</h2>
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                onClick={() => setViewMode('grid')}
              >
                <LayoutGrid className="mr-2 h-4 w-4" />
                Grid View
              </Button>
              <Button
                variant={viewMode === 'calendar' ? 'default' : 'outline'}
                onClick={() => setViewMode('calendar')}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                Calendar View
              </Button>
            </div>
          </div>

          {viewMode === 'grid' && (
            <TournamentFilters
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sortBy={sortBy}
              onSortChange={setSortBy}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              activeFiltersCount={activeFiltersCount}
              onClearFilters={handleClearFilters}
            />
          )}
        </div>

        {/* Calendar or Grid View */}
        {viewMode === 'calendar' ? (
          <CalendarView tournaments={filteredTournaments} />
        ) : (
          <>
            {/* Upcoming Tournaments */}
            <div className="mb-12">
              <h2 className="text-3xl font-bold mb-6">Upcoming Tournaments</h2>
              {isLoading ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <Skeleton key={i} className="h-96 animate-pulse" />
                  ))}
                </div>
              ) : upcomingTournaments.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {upcomingTournaments.map((tournament, index) => (
                    <div 
                      key={tournament.id} 
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <TournamentCard tournament={tournament} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-card rounded-lg border border-dashed border-border">
                  <Trophy className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <h3 className="text-xl font-semibold mb-2">No Upcoming Tournaments</h3>
                  <p className="text-muted-foreground mb-4">
                    {activeFiltersCount > 0 
                      ? 'Try adjusting your filters to see more results.'
                      : 'Check back soon for new tournament announcements!'}
                  </p>
                  {activeFiltersCount > 0 && (
                    <Button variant="outline" onClick={handleClearFilters}>
                      Clear Filters
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Past Tournaments with Pagination */}
            <div>
              <h2 className="text-3xl font-bold mb-6">Past Tournaments</h2>
              {isLoading ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-96 animate-pulse" />
                  ))}
                </div>
              ) : pastTournaments.length > 0 ? (
                <>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {paginatedPastTournaments.map((tournament, index) => (
                      <div 
                        key={tournament.id}
                        style={{ animationDelay: `${index * 0.1}s` }}
                      >
                        <TournamentCard tournament={tournament} />
                      </div>
                    ))}
                  </div>

                  {/* Pagination Controls */}
                  {totalPastPages > 1 && (
                    <div className="flex justify-center items-center gap-4 animate-fade-in">
                      <Button
                        variant="outline"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                      >
                        <ChevronLeft className="h-4 w-4 mr-2" />
                        Previous
                      </Button>
                      <div className="flex gap-2">
                        {Array.from({ length: totalPastPages }, (_, i) => i + 1).map(page => (
                          <Button
                            key={page}
                            variant={currentPage === page ? 'default' : 'outline'}
                            onClick={() => setCurrentPage(page)}
                            className="w-10"
                          >
                            {page}
                          </Button>
                        ))}
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => setCurrentPage(p => Math.min(totalPastPages, p + 1))}
                        disabled={currentPage === totalPastPages}
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12 bg-card rounded-lg border border-dashed border-border">
                  <Trophy className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <h3 className="text-xl font-semibold mb-2">No Past Tournaments</h3>
                  <p className="text-muted-foreground">
                    {activeFiltersCount > 0 
                      ? 'No completed tournaments match your filters.'
                      : 'Past tournament results will appear here.'}
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Leaderboard Link */}
        <div className="mt-12 text-center">
          <Button onClick={() => navigate('/tournaments/leaderboard')} size="lg">
            View Top 10 Leaderboard
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Tournaments;
