# Film Recommendation System in Prolog

A comprehensive, intelligent film recommendation system built entirely in Prolog. This project demonstrates declarative logic programming, knowledge representation, rule-based reasoning, and explainable AI principles.

## 🚀 QUICK START

**To run the system, simply double-click:** `start.bat`

Or see [QUICK_START.md](QUICK_START.md) for detailed instructions!

## 🎯 Project Overview

This system recommends movies to users based on their preferences, viewing history, and ratings. It provides explanations for recommendations and includes advanced features like similarity matching and director-based suggestions.

## ✨ Features

### Core Functionality
- **Smart Recommendations**: Suggests films based on genre preferences and rating thresholds
- **Priority Ranking**: Returns top-N recommendations sorted by rating
- **User Profiles**: Tracks preferences, viewing history, and liked films
- **25 Films**: Diverse collection across 5 genres (Action, Drama, Comedy, Sci-Fi, Horror)
- **3 Sample Users**: Pre-configured with different preferences

### Explainability
- **Detailed Explanations**: Understand why each film was recommended
- **Transparent Logic**: All recommendation rules are clearly documented
- **User-Friendly**: Human-readable explanations for each suggestion

### Advanced Features
- **Similar Films**: Find movies similar to ones you liked
- **Popular Films**: Get highly-rated recommendations (>8.0)
- **Director Matching**: Discover films by directors you enjoy
- **Recent Films**: Filter by release year (2020+)
- **Genre Filtering**: Get recommendations by specific genre

### Analytics
- **Recommendation Counts**: See how many films match each user
- **Genre Statistics**: Average ratings and film counts by genre
- **User Statistics**: Track watched and liked film counts

## 📁 Project Structure

```
film-recommendation-system/
├── film_recommendation.pl    # Main Prolog program
├── example_queries.pl        # Pre-written test queries
├── USAGE_GUIDE.md           # Comprehensive usage documentation
├── README.md                # This file
└── data/                    # CSV datasets (23 genre files)
    ├── action.csv
    ├── comedy.csv
    ├── drama.csv
    ├── horror.csv
    ├── sci-fi.csv
    └── ... (18 more genre files)
```

## 🚀 Getting Started

### Prerequisites
- A Prolog interpreter (SWI-Prolog recommended)
- Download SWI-Prolog from: https://www.swi-prolog.org/download/stable

### Installation

1. Clone or download this repository
2. Navigate to the project directory
3. Choose your interface style

### Quick Start - User-Friendly Interface ⭐ NEW!

**No Prolog knowledge required!**

```bash
# Windows - Simple launcher
run_prolog.bat

# Windows - Fancy PowerShell launcher (with colors!)
.\launch.ps1

# Any OS - Manual
swipl
?- ['ui.pl'].
```

Then just follow the interactive menu! See [UI_GUIDE.md](UI_GUIDE.md) for complete instructions.

### Quick Start - Advanced Mode (Prolog Console)

```prolog
% Load the main program
?- ['film_recommendation.pl'].

% Get recommendations for Alice
?- recommend(alice, Film).

% Get top 3 recommendations for Bob
?- recommend_top(bob, 3, Films).

% Explain a recommendation
?- explain(charlie, 'A Quiet Place', Reason).

% Load and run all examples
?- ['example_queries.pl'].
?- run_examples.
```

## 📖 Usage Examples

### Basic Recommendations

```prolog
% Find all recommendations for a user
?- findall(Film, recommend(alice, Film), Films).
Films = ['John Wick Chapter 3 Parabellum', 
         'Spider Man No Way Home',
         'Avatar The Way of Water', ...].

% Get top 5 highest-rated recommendations
?- recommend_top(alice, 5, Top5).
Top5 = ['John Wick Chapter 3 Parabellum',
        'Spider Man No Way Home',
        'Avatar The Way of Water',
        'Avengers - Age of Ultron',
        'Iron Man 3'].
```

### Explanations

```prolog
% Get explanation for a specific recommendation
?- explain(alice, 'Spider Man No Way Home', Reason).
Reason = 'Film: Spider Man No Way Home (2021) - Highly rated (8.7/10) 
         action film directed by Jon Watts. Matches your preference for 
         action films and exceeds your minimum rating of 7.5.'

% Get all explanations for a user
?- explain_all(bob, Explanations).
Explanations = [
    'Film: Joker (2019) - Highly rated (8.9/10) drama film...',
    'Film: Thor 3 - Ragnarok (2017) - Highly rated...',
    ...
].
```

### Advanced Features

```prolog
% Find films similar to a liked movie
?- recommend_similar(charlie, 'A Quiet Place', Similar).
Similar = 'The Conjuring' ;
Similar = 'IT 2017'.

% Get popular films (rating > 8.0)
?- recommend_popular(alice, Film).
Film = 'John Wick Chapter 3 Parabellum' ;
Film = 'Spider Man No Way Home' ;
...

% Get recent films (2020+)
?- recommend_recent(bob, Film).

% Get films by specific genre
?- recommend_by_genre(charlie, horror, Film).
Film = 'The Conjuring' ;
Film = 'The Nun 2018'.
```

### Analytics

```prolog
% Count recommendations for a user
?- count_recommendations(alice, Count).
Count = 6.

% Get genre statistics
?- genre_statistics(action, Total, Avg).
Total = 5,
Avg = 8.46.

% User statistics
?- user_watched_count(alice, Watched), user_liked_count(alice, Liked).
Watched = 4,
Liked = 3.
```

## 👥 Sample Users

### Alice
- **Preferences**: Action, Sci-Fi
- **Minimum Rating**: 7.5
- **Watched**: 4 films
- **Liked**: 3 films

### Bob
- **Preferences**: Comedy, Drama
- **Minimum Rating**: 8.0
- **Watched**: 3 films
- **Liked**: 2 films

### Charlie
- **Preferences**: Horror, Action, Sci-Fi
- **Minimum Rating**: 7.0
- **Watched**: 4 films
- **Liked**: 3 films

## 🎬 Film Database

The system includes 25 carefully curated films:

- **5 Action Films**: Avengers - Endgame (9.2), John Wick 3 (8.5), Spider-Man (8.7), etc.
- **5 Drama Films**: Titanic (9.1), Joker (8.9), Logan (8.6), etc.
- **5 Comedy Films**: Deadpool 2 (8.3), Thor: Ragnarok (8.4), Wolf of Wall Street (8.7), etc.
- **5 Sci-Fi Films**: Avatar 2 (8.8), Avengers: Age of Ultron (8.1), etc.
- **5 Horror Films**: A Quiet Place (8.5), The Conjuring (8.3), IT (8.1), etc.

## 🔧 Extending the System

### Add New Films

```prolog
?- assert(film('Dune', sci_fi, 2021, 'Denis Villeneuve', 8.4)).
```

### Add New Users

```prolog
?- assert(user(david, [action, comedy], 7.0)).
```

### Record Viewing History

```prolog
?- assert(watched(alice, 'Dune')).
?- assert(liked(alice, 'Dune')).
```

## 🧪 Testing

Run the comprehensive test suite:

```prolog
?- ['example_queries.pl'].
?- run_tests.
```

Run interactive demo:

```prolog
?- demo.
```

View all films:

```prolog
?- show_all_films.
```

## 📚 Documentation

- **[USAGE_GUIDE.md](USAGE_GUIDE.md)**: Comprehensive guide with detailed examples
- **[film_recommendation.pl](film_recommendation.pl)**: Heavily commented source code
- **[example_queries.pl](example_queries.pl)**: Pre-written test queries

## 🎓 Learning Objectives

This project demonstrates:

1. **Declarative Programming**: Logic-based approach to problem-solving
2. **Knowledge Representation**: Facts and rules in Prolog
3. **Backtracking**: Prolog's search mechanism
4. **Pattern Matching**: Unification and term matching
5. **Meta-Predicates**: Using `findall`, `assert`, `retract`
6. **List Processing**: Manipulation and filtering
7. **Explainable AI**: Transparent recommendation logic

## 🔍 Key Predicates

| Predicate | Description |
|-----------|-------------|
| `recommend/2` | Basic recommendation |
| `recommend_top/3` | Top N recommendations |
| `explain/3` | Explain recommendation |
| `recommend_similar/3` | Find similar films |
| `recommend_popular/2` | Get highly-rated films |
| `recommend_by_director/3` | Films by director |
| `count_recommendations/2` | Count total recommendations |
| `genre_statistics/3` | Genre analytics |

## 💡 Recommendation Algorithm

Films are recommended based on:

1. **Genre Matching**: Film genre ∈ User preferred genres
2. **Rating Filter**: Film rating ≥ User minimum rating
3. **Novelty**: Film ∉ User watched films
4. **Priority**: Higher-rated films ranked first

### Similarity Calculation

Films are similar if:
- Same genre
- Released within 5 years
- Ratings within 1.0 point

## 🌟 Future Enhancements

Possible extensions:
- [ ] Collaborative filtering (user-to-user similarity)
- [ ] Content-based filtering (plot descriptions)
- [ ] Machine learning integration
- [ ] Real-time CSV data loading
- [ ] Web interface (using Pengines)
- [ ] Actor-based recommendations
- [ ] Mood-based filtering
- [ ] Time-of-day recommendations

## 📊 Performance

- **Database Size**: 25 films, 3 users
- **Scalability**: Easily handles hundreds of films
- **Query Time**: Instant for current dataset
- **Memory**: Minimal footprint

## 🤝 Contributing

This is an educational project. Feel free to:
- Add more films to the database
- Create additional recommendation rules
- Implement new features
- Improve documentation

## 📝 License

This project is provided as-is for educational purposes.

## 🙏 Acknowledgments

- Film data sourced from the provided CSV datasets
- Built using SWI-Prolog
- Inspired by modern recommendation systems

## 📞 Support

For issues or questions:
1. Check [USAGE_GUIDE.md](USAGE_GUIDE.md) for detailed documentation
2. Review the commented source code in [film_recommendation.pl](film_recommendation.pl)
3. Run example queries from [example_queries.pl](example_queries.pl)

---

**Made with ❤️ using Prolog**