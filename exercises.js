// The exercise library.
// name | kind | muscles (1 = main, :.5 = works hard as a helper, :.25 = a little) | joints under load
// kinds: s = weight and reps, b = bodyweight reps with optional added weight, h = seconds held, t = minutes and distance
export const DATA = {
Chest: `Bench press|s|chest triceps:.5 fdelt:.5 lats:.25|SEW
Incline bench press|s|chest fdelt:.5 triceps:.5|SEW
Decline bench press|s|chest triceps:.5 fdelt:.25|SEW
Close-grip bench press|s|triceps chest fdelt:.5|SEW
Smith machine bench press|s|chest triceps:.5 fdelt:.5|SE
Smith machine incline press|s|chest fdelt:.5 triceps:.5|SE
Dumbbell press|s|chest triceps:.5 fdelt:.5|S
Incline dumbbell press|s|chest fdelt:.5 triceps:.5|S
Decline dumbbell press|s|chest triceps:.5 fdelt:.25|S
Floor press|s|chest triceps:.5 fdelt:.25|EW
Squeeze press|s|chest triceps:.5 fdelt:.25|S
Chest press machine|s|chest triceps:.5 fdelt:.5|E
Incline chest press machine|s|chest fdelt:.5 triceps:.5|E
Cable fly|s|chest fdelt:.25|S
Low to high cable fly|s|chest fdelt:.5|S
High to low cable fly|s|chest fdelt:.25|S
Dumbbell fly|s|chest fdelt:.25 biceps:.25|S
Incline dumbbell fly|s|chest fdelt:.5|S
Pec deck|s|chest fdelt:.25|S
Dumbbell pullover|s|chest lats triceps:.25|S
Plate press|s|chest fdelt:.5 triceps:.25|
Push-up|b|chest triceps:.5 fdelt:.5 abs:.25|SW
Incline push-up|b|chest triceps:.5 fdelt:.25|W
Decline push-up|b|chest fdelt:.5 triceps:.5 abs:.25|SW
Diamond push-up|b|triceps chest fdelt:.5|EW
Wide push-up|b|chest triceps:.5 fdelt:.5|SW
Dip|b|chest triceps fdelt:.5|SE`,
Back: `Deadlift|s|lowback glutes hams traps:.5 forearms:.5 quads:.5 lats:.5 midback:.5|BK
Rack pull|s|traps lowback midback:.5 glutes:.5 forearms:.5 lats:.25|B
Trap bar deadlift|s|glutes quads hams:.5 lowback:.5 traps:.5 forearms:.5|KB
Barbell row|s|midback lats biceps:.5 rdelt:.5 lowback:.5 forearms:.5 traps:.25|B
Pendlay row|s|midback lats biceps:.5 rdelt:.5 lowback:.5 forearms:.25|B
Underhand barbell row|s|lats midback biceps rdelt:.25 lowback:.5 forearms:.5|BE
T-bar row|s|midback lats biceps:.5 rdelt:.5 lowback:.5 forearms:.25|B
Dumbbell row|s|lats midback biceps:.5 rdelt:.5 forearms:.5|
Chest-supported row|s|midback lats:.5 rdelt:.5 biceps:.5 traps:.25|
Seated cable row|s|midback lats biceps:.5 rdelt:.5 forearms:.25|B
Wide-grip cable row|s|midback rdelt lats:.5 biceps:.5 traps:.5|B
Machine row|s|midback lats biceps:.5 rdelt:.5|
Single-arm cable row|s|lats midback:.5 biceps:.5 rdelt:.25|
Inverted row|b|midback lats:.5 biceps:.5 rdelt:.5 abs:.25|
Meadows row|s|lats midback rdelt:.5 biceps:.5 forearms:.5|B
Seal row|s|midback lats biceps:.5 rdelt:.5|
Pull-up|b|lats biceps:.5 midback:.5 forearms:.5 abs:.25|SE
Wide-grip pull-up|b|lats midback:.5 biceps:.25 forearms:.5|S
Neutral-grip pull-up|b|lats biceps:.5 midback:.5 forearms:.5|SE
Chin-up|b|lats biceps midback:.5 forearms:.5|SE
Assisted pull-up|s|lats biceps:.5 midback:.5|SE
Lat pulldown|s|lats biceps:.5 midback:.5 forearms:.25|S
Close-grip pulldown|s|lats biceps:.5 midback:.5 forearms:.25|S
Reverse-grip pulldown|s|lats biceps midback:.5|SE
Single-arm pulldown|s|lats biceps:.5 midback:.25|
Straight-arm pulldown|s|lats triceps:.25 abs:.25|
Back extension|b|lowback glutes:.5 hams:.5|B
Reverse hyperextension|b|glutes lowback:.5 hams:.5|
Superman|b|lowback glutes:.5|
Good morning|s|hams lowback glutes:.5|B
Face pull|s|rdelt midback:.5 traps:.5|`,
Shoulders: `Overhead press|s|fdelt sdelt:.5 triceps:.5 traps:.5 abs:.25|SWB
Seated barbell press|s|fdelt sdelt:.5 triceps:.5 traps:.25|SW
Push press|s|fdelt sdelt:.5 triceps:.5 quads:.25 glutes:.25|SWB
Dumbbell shoulder press|s|fdelt sdelt:.5 triceps:.5 traps:.25|S
Arnold press|s|fdelt sdelt:.5 triceps:.5|S
Shoulder press machine|s|fdelt sdelt:.5 triceps:.5|S
Smith machine shoulder press|s|fdelt sdelt:.5 triceps:.5|S
Landmine press|s|fdelt chest:.5 triceps:.5 obliques:.25|S
Pike push-up|b|fdelt triceps:.5 sdelt:.5|SW
Handstand push-up|b|fdelt triceps sdelt:.5 traps:.5|SW
Front raise|s|fdelt chest:.25 sdelt:.25|S
Plate front raise|s|fdelt sdelt:.25 forearms:.25|S
Lateral raise|s|sdelt traps:.25 fdelt:.25|S
Cable lateral raise|s|sdelt traps:.25|
Seated lateral raise|s|sdelt traps:.25 fdelt:.25|S
Machine lateral raise|s|sdelt|
Leaning lateral raise|s|sdelt traps:.25|
Upright row|s|sdelt traps biceps:.5 fdelt:.25|SW
Rear delt fly|s|rdelt midback:.5 traps:.25|
Reverse pec deck|s|rdelt midback:.5 traps:.25|
Cable rear delt fly|s|rdelt midback:.5|
Rear delt row|s|rdelt midback:.5 biceps:.25|
Band pull-apart|b|rdelt midback:.5 traps:.25|
Shrug|s|traps forearms:.5|
Barbell shrug|s|traps forearms:.5|
Cable shrug|s|traps forearms:.25|
Y raise|s|traps rdelt:.5 sdelt:.5 midback:.25|`,
Biceps: `Biceps curl|s|biceps forearms:.5|EW
Barbell curl|s|biceps forearms:.5 fdelt:.25|EW
EZ-bar curl|s|biceps forearms:.5|E
Hammer curl|s|biceps forearms|E
Cross-body hammer curl|s|biceps forearms|E
Incline dumbbell curl|s|biceps forearms:.25|E
Preacher curl|s|biceps forearms:.25|E
Machine preacher curl|s|biceps forearms:.25|E
Concentration curl|s|biceps forearms:.25|
Spider curl|s|biceps forearms:.25|
Cable curl|s|biceps forearms:.25|
Rope hammer curl|s|biceps forearms:.5|
Bayesian cable curl|s|biceps forearms:.25|
Drag curl|s|biceps rdelt:.25 forearms:.25|
Zottman curl|s|biceps forearms|EW
21s curl|s|biceps forearms:.5|E`,
Triceps: `Triceps pushdown|s|triceps forearms:.25|
Rope pushdown|s|triceps forearms:.25|
Reverse-grip pushdown|s|triceps forearms:.25|W
Single-arm pushdown|s|triceps|
Skull crusher|s|triceps|E
Overhead triceps extension|s|triceps|ES
Overhead cable extension|s|triceps|S
Dumbbell overhead extension|s|triceps|ES
Triceps kickback|s|triceps rdelt:.25|
JM press|s|triceps chest:.5|E
Bench dip|b|triceps chest:.5 fdelt:.5|SW
Triceps dip machine|s|triceps chest:.5 fdelt:.25|S`,
Forearms: `Wrist curl|s|forearms|W
Reverse wrist curl|s|forearms|W
Behind-the-back wrist curl|s|forearms|W
Reverse curl|s|forearms biceps:.5|W
Wrist roller|s|forearms fdelt:.25|W
Plate pinch|h|forearms|
Gripper|s|forearms|
Dead hang|h|forearms lats:.5|S
Farmer’s carry|h|forearms traps abs:.5 obliques:.5 glutes:.25|
Towel hang|h|forearms lats:.5 biceps:.25|S`,
Legs: `Squat|s|quads glutes lowback:.5 hams:.5 abs:.25|KB
Low-bar squat|s|quads glutes hams:.5 lowback:.5|KB
Front squat|s|quads glutes:.5 abs:.5 midback:.25|KW
Box squat|s|quads glutes hams:.5 lowback:.5|KB
Goblet squat|s|quads glutes:.5 abs:.25 biceps:.25|K
Smith machine squat|s|quads glutes:.5|K
Hack squat|s|quads glutes:.5|K
Machine squat|s|quads glutes:.5 hams:.25|K
Pendulum squat|s|quads glutes:.5|K
Sissy squat|b|quads|K
Bodyweight squat|b|quads glutes:.5|K
Jump squat|b|quads glutes:.5 calves:.5|KA
Wall sit|h|quads glutes:.25|K
Leg press|s|quads glutes:.5 hams:.25|K
High-foot leg press|s|glutes hams:.5 quads:.5|K
Leg extension|s|quads|K
Lunge|s|quads glutes hams:.5|KA
Walking lunge|s|quads glutes hams:.5 calves:.25|KA
Reverse lunge|s|glutes quads hams:.5|K
Bulgarian split squat|s|quads glutes hams:.5|KA
Split squat|s|quads glutes:.5|K
Step-up|s|quads glutes hams:.25 calves:.25|K
Pistol squat|b|quads glutes calves:.25|KA
Cossack squat|b|quads glutes:.5 hams:.25|KA
Romanian deadlift|s|hams glutes lowback:.5 forearms:.5 traps:.25|B
Stiff-leg deadlift|s|hams glutes:.5 lowback:.5 forearms:.5|B
Single-leg Romanian deadlift|s|hams glutes lowback:.25 forearms:.25|B
Sumo deadlift|s|glutes quads hams:.5 lowback:.5 traps:.5 forearms:.5|BK
Leg curl|s|hams calves:.25|
Seated leg curl|s|hams calves:.25|
Lying leg curl|s|hams calves:.25|
Nordic curl|b|hams glutes:.25 calves:.25|K
Sliding leg curl|b|hams glutes:.5|
Glute-ham raise|b|hams glutes:.5 lowback:.5 calves:.25|K`,
'Glutes and hips': `Hip thrust|s|glutes hams:.5 quads:.25|
Barbell glute bridge|s|glutes hams:.5|
Glute bridge|b|glutes hams:.5|
Single-leg glute bridge|b|glutes hams:.5|
Cable kickback|s|glutes hams:.25|
Cable pull-through|s|glutes hams:.5 lowback:.25|
Hip abduction machine|s|glutes|
Hip adduction machine|s|quads:.5 glutes:.25|
Kettlebell swing|s|glutes hams lowback:.5 fdelt:.25 forearms:.5|B
Frog pump|b|glutes|
Lateral band walk|b|glutes|`,
Calves: `Calf raise|s|calves|A
Seated calf raise|s|calves|
Leg press calf raise|s|calves|
Smith machine calf raise|s|calves|A
Single-leg machine calf raise|s|calves|A
Donkey calf raise|s|calves|A
Single-leg calf raise|b|calves|A
Tibialis raise|b|calves:.5|
Calf jumps|b|calves|A`,
Core: `Plank|h|abs obliques:.5 fdelt:.25 glutes:.25|S
Side plank|h|obliques abs:.5 glutes:.25|S
Weighted plank|h|abs obliques:.5|S
Hollow hold|h|abs|
Dragon flag|b|abs obliques:.5 lats:.25|S
L-sit|h|abs quads:.25 triceps:.5|SW
Hanging leg raise|b|abs obliques:.5 forearms:.5|S
Hanging knee raise|b|abs obliques:.5 forearms:.25|S
Captain’s chair knee raise|b|abs obliques:.5|
Lying leg raise|b|abs obliques:.25|B
Cable crunch|s|abs|
Machine crunch|s|abs|
Crunch|b|abs|
Decline crunch|b|abs|
Sit-up|b|abs|B
V-up|b|abs quads:.25|B
Reverse crunch|b|abs|
Bicycle crunch|b|abs obliques|
Mountain climber|b|abs obliques:.5 fdelt:.25 quads:.25|SW
Toe touch|b|abs|
Dead bug|b|abs obliques:.25|
Bird dog|b|lowback glutes:.5 abs:.25|
Ab wheel rollout|b|abs lats:.5 obliques:.25|BS
Russian twist|s|obliques abs:.5|B
Cable woodchop|s|obliques abs:.5|
Pallof press|s|obliques abs:.5|
Dumbbell side bend|s|obliques forearms:.25|
Heel touch|b|obliques abs:.5|
Suitcase carry|h|obliques forearms traps:.5|`,
'Full body': `Power clean|s|traps glutes hams quads:.5 lowback:.5 fdelt:.5 forearms:.5|KBW
Clean and press|s|fdelt glutes quads traps:.5 triceps:.5 hams:.5|KBSW
Snatch|s|traps glutes quads fdelt:.5 hams:.5 lowback:.5|KBSW
Thruster|s|quads fdelt glutes:.5 triceps:.5 sdelt:.5|KS
Turkish get-up|s|fdelt abs obliques glutes:.5 triceps:.25|S
Burpee|b|quads chest:.5 abs:.5 fdelt:.5 triceps:.5 calves:.25|KW
Man maker|s|chest midback:.5 quads:.5 fdelt:.5 triceps:.5|SW
Muscle-up|b|lats chest triceps biceps:.5 forearms:.5|SE
Rope climb|b|lats biceps forearms abs:.5|SE
Sled push|h|quads glutes calves hams:.5|K
Battle ropes|h|fdelt sdelt:.5 forearms:.5 abs:.5|S
Tyre flip|b|glutes quads lowback traps:.5 biceps:.5 forearms:.5|B
Surya namaskar|b|fdelt:.5 triceps:.5 abs:.5 hams:.25 lowback:.25|W
Hindu push-up|b|chest fdelt triceps:.5 abs:.25|SW
Hindu squat|b|quads calves:.5 glutes:.5|K`,
Cardio: `Treadmill run|t|quads:.25 calves:.25 hams:.25|KA
Outdoor run|t|quads:.25 calves:.25 hams:.25|KA
Walking|t||
Incline walk|t|glutes:.25 calves:.25|
Hiking|t|quads:.25 glutes:.25 calves:.25|KA
Cycling|t|quads:.25|K
Stationary bike|t|quads:.25|K
Assault bike|t|quads:.25 fdelt:.25|K
Rowing machine|t|midback:.25 lats:.25 quads:.25|B
Elliptical|t||
Stair climber|t|glutes:.25 quads:.25 calves:.25|K
Skipping|t|calves:.25|AK
Swimming|t|lats:.25 fdelt:.25|S
Badminton|t|calves:.25|KA
Football|t|quads:.25 calves:.25|KA
Cricket|t||
Basketball|t|calves:.25 quads:.25|KA
Boxing|t|fdelt:.25 obliques:.25|SW
Dancing|t||
Yoga|t|abs:.25|`
};
/** part of body weight that a bodyweight exercise moves */
export const SHARE = { 'Push-up': .65, 'Incline push-up': .5, 'Decline push-up': .7, 'Diamond push-up': .65, 'Wide push-up': .65, 'Hindu push-up': .65, 'Pike push-up': .65, 'Handstand push-up': .95, 'Bench dip': .55, 'Inverted row': .6, 'Band pull-apart': .1, 'Back extension': .4, 'Reverse hyperextension': .35, Superman: .25, 'Hanging leg raise': .35, 'Hanging knee raise': .3, 'Captain’s chair knee raise': .3, 'Lying leg raise': .3, Crunch: .3, 'Dragon flag': .5, 'Decline crunch': .35, 'Sit-up': .35, 'V-up': .4, 'Reverse crunch': .3, 'Bicycle crunch': .3, 'Mountain climber': .2, 'Toe touch': .25, 'Dead bug': .2, 'Bird dog': .2, 'Heel touch': .2, 'Ab wheel rollout': .5, 'Bodyweight squat': .7, 'Hindu squat': .7, 'Jump squat': .75, 'Sissy squat': .7, 'Pistol squat': .85, 'Cossack squat': .75, 'Nordic curl': .6, 'Sliding leg curl': .4, 'Glute-ham raise': .5, 'Glute bridge': .5, 'Single-leg glute bridge': .55, 'Frog pump': .4, 'Lateral band walk': .1, 'Tibialis raise': .1, 'Calf jumps': .9, 'Single-leg calf raise': .95, Burpee: .7, 'Surya namaskar': .5, 'Tyre flip': 1 };
