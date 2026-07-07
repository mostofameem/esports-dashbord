# Exa E-Sports FIFA Tournament Management System
## Product Requirement Document (PRD)

> A modern web application for managing the Exabyting FIFA tournament with automatic standings, knockout progression, player statistics, and an admin panel.

---

# Table of Contents

1. Project Overview
2. Goals
3. User Roles
4. Features
5. Pages
6. Group Stage
7. Fixtures
8. Knockout Stage
9. Top Scorers
10. Player Profiles
11. Statistics
12. Admin Panel
13. Database Design
14. Business Rules
15. Tech Stack
16. Development Roadmap
17. Future Improvements

---

# 1. Project Overview

The application will manage the complete lifecycle of the Exabyting FIFA Tournament.

The system should automatically:

- Calculate standings
- Calculate points
- Calculate goal difference
- Rank players
- Determine qualifiers
- Generate knockout fixtures
- Advance winners automatically
- Track player statistics
- Maintain top scorer leaderboard

The goal is to eliminate all manual calculations.

---

# 2. Goals

## Public Users

- View tournament standings
- View fixtures
- View knockout bracket
- View player statistics
- View top scorers
- Follow tournament progress live

## Admin

- Manage tournament
- Manage players
- Enter match results
- Update goal scorers
- Generate knockout stage
- Control tournament status

---

# 3. User Roles

## Public

Can:

- View standings
- View fixtures
- View knockout tree
- View statistics
- View player profiles

Cannot edit anything.

---

## Admin

Can:

- Add/Edit/Delete players
- Assign players into groups
- Create fixtures
- Enter scores
- Enter goal scorers
- Manage knockout matches
- Generate knockout automatically
- Reset tournament

---

# 4. Main Features

## Dashboard

Displays:

- Tournament Banner
- Current Stage
- Next Match
- Matches Played
- Remaining Matches
- Current Leader
- Current Top Scorer

Quick Stats

- Players
- Groups
- Matches
- Goals
- Leader
- Champion (when completed)

---

# Navigation

- Dashboard
- Groups
- Fixtures
- Knockout
- Top Scorers
- Statistics
- Players
- Admin

---

# 5. Group Stage

Each group displays:

- Group Name
- Standings Table
- Upcoming Matches
- Completed Matches

Example

```
Group A

1. Mostofa
2. Suman
3. Rifat
4. Mukitul
5. Chandra
```

---

## Standings Columns

| Column | Description |
|----------|------------|
| P | Played |
| W | Wins |
| D | Draws |
| L | Losses |
| GF | Goals For |
| GA | Goals Against |
| GD | Goal Difference |
| Pts | Points |

---

## Ranking Rules

Sort by:

1. Highest Points
2. Goal Difference
3. Goals Scored
4. Head-to-Head
5. Alphabetical

---

## Qualification Status

Each player row should display a status badge.

### SAFE

🟢 Green

Player has mathematically qualified.

---

### IN RACE

🟡 Yellow

Still has chance to qualify.

---

### ELIMINATED

🔴 Red

Cannot qualify anymore.

These should update automatically after every match.

---

# 6. Fixtures

Fixtures organized by

```
Week
    ↓
Day
    ↓
Matches
```

Each match card contains:

- Player A
- Player B
- Date
- Time
- Status
- Score

---

## Match Status

- Upcoming
- Live
- Completed
- Cancelled

---

## Match Details

Each match page contains

- Final Score
- Goal Scorers
- Match Notes
- Man of the Match

---

## Admin Result Entry

Admin enters:

- Final Score
- Goal Scorers
- Match Notes
- MOTM

Upon saving, the system automatically updates:

- Standings
- Points
- Goal Difference
- Player Stats
- Top Scorers
- Qualification Status
- Knockout Bracket

---

# 7. Knockout Stage

Visual tournament bracket.

```
Quarterfinal

↓

Semifinal

↓

Final

↓

Champion
```

Winner automatically advances after score submission.

---

## Bracket Structure

Quarter Finals

- A1 vs D2
- B1 vs C2
- C1 vs B2
- D1 vs A2

↓

Semifinals

↓

Third Place Match

↓

Grand Final

↓

Champion

---

Winner

🟢 Green Border

Loser

Gray Border

Champion

Gold Card
Confetti Animation
Trophy Animation

---

# 8. Top Scorers

Separate page.

Leaderboard

| Rank | Player | Goals |
|------|---------|-------|
| 1 | Mostofa | 18 |
| 2 | Suman | 15 |

Each player displays

- Goals
- Matches
- Average Goals
- Hat Tricks

---

# 9. Player Profile

Displays

- Avatar
- Name
- Group
- Played
- Wins
- Draws
- Losses
- Goals
- Goal Difference
- Points
- Current Rank

Recent Matches

Performance Chart

---

# 10. Statistics

Tournament-wide statistics.

Examples

- Total Goals
- Most Goals
- Most Wins
- Highest Goal Difference
- Longest Winning Streak
- Average Goals Per Match
- Biggest Win
- Clean Sheets

---

# 11. Admin Panel

Sections

- Tournament
- Players
- Groups
- Fixtures
- Results
- Knockout
- Statistics
- Settings

---

## Player Management

- Add Player
- Edit Player
- Delete Player
- Upload Avatar
- Assign Group

---

## Group Management

- Create Groups
- Rename Groups
- Move Players

---

## Fixture Management

- Manual Fixture Creation
- Auto Generate Round Robin Fixtures

---

## Result Management

Admin enters:

- Score
- Goal Scorers
- Notes
- MOTM

Everything updates automatically.

---

# 12. Database Design

## Player

```text
id
name
avatar
group
played
wins
draws
losses
gf
ga
gd
points
goals
rank
```

---

## Match

```text
id
stage
group
playerA
playerB
scoreA
scoreB
winner
status
date
notes
```

---

## Goal

```text
id
matchId
playerId
minute
```

---

## Tournament

```text
id
name
status
currentStage
startedAt
endedAt
```

---

# 13. Automatic Calculations

After every completed match:

- Update Played
- Update Wins
- Update Draws
- Update Losses
- Update Goals For
- Update Goals Against
- Update Goal Difference
- Update Points
- Update Rankings
- Update Qualification Status
- Update Top Scorers
- Update Knockout Bracket

No manual calculations should ever be required.

---

# 14. Business Rules

## Group Ranking

Priority:

1. Points
2. Goal Difference
3. Goals Scored
4. Head-to-Head
5. Alphabetical

---

## Qualification

Statuses:

- SAFE
- IN RACE
- ELIMINATED

Calculated automatically.

---

## Knockout

Quarter Finals

```
A1 vs D2
B1 vs C2
C1 vs B2
D1 vs A2
```

Winner automatically advances.

---

## Top Scorers

Updated from recorded goal scorers after every match.

---

# 15. Suggested Tech Stack

## Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Framer Motion
- TanStack Query

---

## Backend

- Spring Boot
- Spring Security
- JWT Authentication
- Hibernate

---

## Database

PostgreSQL

---

## Storage

Cloudinary

---

## Deployment

Frontend

- Vercel

Backend

- Railway
- Render

Database

- Neon PostgreSQL

---

# 16. Development Roadmap

## Phase 1

- Authentication
- Database
- Player CRUD
- Groups

---

## Phase 2

- Fixtures
- Group Standings
- Automatic Ranking
- Qualification Logic

---

## Phase 3

- Knockout Bracket
- Automatic Winner Progression

---

## Phase 4

- Statistics
- Top Scorers
- Player Profiles

---

## Phase 5

- UI Polish
- Animations
- Mobile Responsive
- Deployment

---

# 17. Future Improvements

- Live Match Updates (WebSockets)
- Discord Notifications
- Match Streaming Links
- Player ELO Ratings
- Tournament History
- Multiple Tournaments
- MVP Awards
- Golden Boot
- Golden Glove
- Admin Activity Logs
- PDF Export
- Excel Export

---

# Success Criteria

- Zero manual calculations
- Automatic standings
- Automatic qualification
- Automatic knockout progression
- Responsive UI
- Fast admin workflow
- Public users can follow the tournament in real time