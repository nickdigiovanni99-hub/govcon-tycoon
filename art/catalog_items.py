# Sprite list for the extended build-mode catalog: sprite id -> (builder, kwargs, rotations).
# Rotations: FOUR for free-standing pieces you see from every side, TWO for pieces that stand against a wall
# (their fronts face the camera at 0 and 90), ONE for round or symmetric pieces. ('face', [...]) is for
# walk-in rooms: the room never turns, only its contents, so the cutaway walls always face the camera.
F = [0, 90, 180, 270]; T = [0, 90]; O = [0]
MORE = {
    # seating
    'sofa_navy': ('k_sofa', dict(color='#2b3a55'), F), 'sofa_sage': ('k_sofa', dict(color='#8a9a7b'), F), 'sofa_rust': ('k_sofa', dict(color='#a5532e'), F),
    'loveseat': ('k_sofa', dict(w=1.5, color='#c9bfae', n=2), F), 'loveseat_pink': ('k_sofa', dict(w=1.5, color='#d8a7a0', n=2), F),
    'chesterfield': ('k_chesterfield', {}, F), 'chesterfield_green': ('k_chesterfield', dict(color='#2f4a3e'), F),
    'sectional': ('k_sectional', {}, F), 'sectional_navy': ('k_sectional', dict(color='#2b3a55'), F),
    'mid_chair': ('k_armchair_mid', {}, F), 'mid_chair_teal': ('k_armchair_mid', dict(color='#3f6f6a'), F), 'mid_chair_mustard': ('k_armchair_mid', dict(color='#c9a23a'), F),
    'recliner': ('k_recliner', {}, F), 'rocking': ('k_rocking', {}, F),
    'beanbag': ('k_beanbag', {}, O), 'beanbag_blue': ('k_beanbag', dict(color='#2f6b9a'), O), 'beanbag_grey': ('k_beanbag', dict(color='#8c8a83'), O),
    'pouf': ('k_ottoman', {}, O), 'ottoman_sq': ('k_ottoman', dict(color='#8a6a4f', round_=False), T),
    'chaise': ('k_chaise', {}, F), 'dining_chair': ('k_dining_chair', {}, F), 'bar_stool': ('k_bar_stool', {}, O),
    'gaming_chair': ('k_gaming_chair', {}, F), 'gaming_chair_blue': ('k_gaming_chair', dict(color='#2f6bd0'), F),
    'entry_bench': ('k_entry_bench', {}, T), 'egg_chair': ('k_egg_chair', {}, F), 'floor_cushions': ('k_floor_cushions', {}, O), 'massage_chair': ('k_massage_chair', {}, F),
    # tables
    'round_dining': ('k_round_dining', {}, O), 'farm_table': ('k_farm_table', {}, T), 'glass_coffee': ('k_glass_coffee', {}, T),
    'side_round': ('k_side_table', {}, O), 'side_square': ('k_side_table', dict(shape='square'), O), 'console_table': ('k_console_table', {}, T),
    'bistro_set': ('k_bistro_set', {}, O), 'nesting': ('k_nesting_tables', {}, O),
    # desks
    'writing_desk': ('k_writing_desk', {}, F), 'writing_desk_oak': ('k_writing_desk', dict(color='#c79b6b'), F), 'l_desk': ('k_l_desk', dict(chair=False), F),
    'bench_desks': ('k_bench_desks', dict(chair=False), T), 'cube_modern': ('k_cube', dict(chair=False), F), 'cube_blue': ('k_cube', dict(panel='#3f5e7a', chair=False), F), 'cube_green': ('k_cube', dict(panel='#5f7d6a', chair=False), F),
    'cube_low': ('k_cube', dict(panel='#c9bfae', tall=1.05, chair=False), F), 'cube_quad': ('k_cube_quad', dict(chair=False), T), 'exec_desk2': ('k_exec_desk2', dict(chair=False), F), 'exec_chair': ('k_exec_chair', {}, F),
    'sitstand': ('k_sitstand', {}, F),
    # bedroom
    'bed_king': ('k_bed', dict(w=1.95, l=2.15, up='#8c8a83', duvet='#f1efea', throw='#2f4a6b'), F), 'bed_single': ('k_bed', dict(w=1.0, l=2.0, frame='#d9bf98', throw='#c0703a'), F),
    'bed_oak': ('k_bed', dict(frame='#c79b6b', throw='#3e6b4f'), F), 'bed_navy': ('k_bed', dict(up='#2b3a55', throw='#c9a23a'), F), 'bunk': ('k_bunk', {}, F),
    'dresser': ('k_dresser', {}, T), 'dresser_white': ('k_dresser', dict(color='#ece7dd'), T), 'wardrobe2': ('k_wardrobe', {}, T), 'vanity': ('k_vanity', {}, T),
    'floor_mirror': ('k_floor_mirror', {}, T), 'daybed': ('k_daybed', {}, F),
    # storage
    'sideboard': ('k_sideboard', {}, T), 'sideboard_oak': ('k_sideboard', dict(color='#c79b6b'), T), 'cube_shelf': ('k_cube_shelf', {}, T), 'ladder_shelf': ('k_ladder_shelf', {}, T),
    'china_cabinet': ('k_tall_cabinet', {}, T), 'cabinet_navy': ('k_tall_cabinet', dict(color='#2f4a5e', glass_=False), T), 'file_cabs': ('k_file_cabinets', {}, T),
    'lockers': ('k_lockers', {}, T), 'shoe_rack': ('k_shoe_rack', {}, T), 'coat_rack': ('k_coat_rack', {}, O),
    'bookcase_dark': ('k_bookcase', {}, T), 'bookcase_white': ('k_bookcase', dict(color='#ece7dd'), T),
    # kitchen
    'range': ('k_range', {}, T), 'island': ('k_island', {}, T), 'fridge2': ('k_fridge2', {}, T), 'wine_fridge': ('k_wine_fridge', {}, T), 'coffee_station': ('k_coffee_station', {}, T),
    'drip_coffee': ('k_drip_coffee', {}, T), 'kitchen_run': ('k_kitchen_run', {}, T), 'kitchen_navy': ('k_kitchen_run', dict(cab='#2f4a5e', top='#ece8e1'), T),
    'kitchen_sage': ('k_kitchen_run', dict(cab='#8a9a7b', top='#ece8e1'), T), 'pantry': ('k_pantry', {}, T), 'microwave_cart': ('k_microwave_cart', {}, T), 'bins': ('k_bins', {}, T),
    'breakfast_bar': ('k_breakfast_bar', {}, T), 'snack_wall': ('k_snack_wall', {}, T), 'kegerator': ('k_kegerator', {}, T), 'communal_table': ('k_communal_table', {}, T),
    'espresso_cart': ('k_espresso_cart', {}, T), 'micro_station': ('k_micro_station', {}, T), 'glass_fridge': ('k_glass_fridge', {}, T), 'tea_bar': ('k_tea_bar', {}, T),
    # bathroom
    'clawfoot': ('k_clawfoot', {}, T), 'shower': ('k_shower', {}, T), 'toilet': ('k_toilet', {}, T), 'bath_vanity': ('k_bath_vanity', {}, T), 'towel_rack': ('k_towel_rack', {}, T),
    # lighting
    'arc_lamp': ('k_arc_lamp', {}, T), 'tripod_lamp': ('k_tripod_lamp', {}, O), 'torchiere': ('k_torchiere', {}, O), 'paper_lantern': ('k_paper_lantern', {}, O),
    'table_lamp': ('k_table_lamp', {}, O), 'neon_open': ('k_neon_sign', {}, T), 'neon_vibes': ('k_neon_sign', dict(word='GOOD VIBES', color='#4fd0ff'), T), 'pendants': ('k_pendant_set', {}, T),
    # decor
    'wall_art': ('k_wall_art', {}, T), 'wall_art2': ('k_wall_art', dict(w=0.9, h=1.2, seed=5, frame='#c9a23a'), T), 'wall_art3': ('k_wall_art', dict(w=1.6, h=0.8, seed=9, frame='#f1efea'), T),
    'gallery_wall': ('k_gallery_wall', {}, T), 'round_mirror': ('k_round_mirror', {}, T), 'wall_clock': ('k_wall_clock', {}, T), 'globe': ('k_globe', {}, O), 'sculpture': ('k_sculpture', {}, O),
    'flower_vase': ('k_flower_vase', {}, O), 'pampas': ('k_pampas', {}, O), 'fireplace': ('k_fireplace', {}, T), 'guitar': ('k_guitar', {}, O), 'turntable': ('k_turntable', {}, T),
    'piano': ('k_piano', {}, T), 'grand_piano': ('k_grand_piano', {}, F), 'dog_bed': ('k_dog_bed', {}, O), 'cat_tree': ('k_cat_tree', {}, O), 'trophy_case': ('k_trophy_case', {}, T),
    'world_map': ('k_world_map', {}, T), 'flag_us': ('flag', {}, O),
    # plants
    'snake_plant': ('k_snake_plant', {}, O), 'monstera': ('k_monstera', {}, O), 'cactus_trio': ('k_cactus_trio', {}, O), 'olive_tree': ('k_olive_tree', {}, O), 'palm': ('k_palm', {}, O),
    'bonsai': ('k_bonsai', {}, O), 'planter_box': ('k_planter_box', {}, T), 'fern_stand': ('k_fern_stand', {}, O),
    # rugs
    'round_rug': ('k_round_rug', {}, O), 'round_rug_rust': ('k_round_rug', dict(color='#c0703a', ring='#e8e2d6'), O), 'persian': ('k_persian', {}, T), 'shag': ('k_shag', {}, T),
    'shag_grey': ('k_shag', dict(color='#8c8a83'), T), 'runner': ('k_runner', {}, T), 'kilim': ('k_kilim', {}, T),
    # electronics and fun
    'media_wall': ('k_media_wall', {}, T), 'projector': ('k_projector', {}, T), 'speakers': ('k_speakers', {}, T), 'jukebox': ('k_jukebox', {}, T), 'pinball': ('k_pinball', {}, F),
    'foosball': ('k_foosball', {}, T), 'air_hockey': ('k_air_hockey', {}, T), 'dartboard': ('k_dartboard', {}, T), 'poker_table': ('k_poker_table', {}, T), 'dj_booth': ('k_dj_booth', {}, T),
    'vr_mat': ('k_vr_mat', {}, O), 'gaming_couch': ('k_gaming_couch', {}, F),
    # gym
    'spin_bike': ('k_spin_bike', {}, F), 'elliptical': ('k_elliptical', {}, F), 'power_rack': ('k_power_rack', {}, F), 'kettlebells': ('k_kettlebells', {}, T),
    'punching_bag': ('k_punching_bag', {}, O), 'cable_machine': ('k_cable_machine', {}, T), 'stair_climber': ('k_stair_climber', {}, F), 'pullup': ('k_pullup_station', {}, T),
    'stretch_zone': ('k_stretch_zone', {}, T), 'sauna': ('k_sauna', {}, T),
    # office systems
    'pod2': ('k_pod2', {}, F), 'focus_pod': ('k_focus_pod', {}, F), 'walled_office': ('k_room', {}, ('face', F)),
    'exec_office': ('k_room', dict(L=3.6, D=3.6, wall='wood', room='exec', door=(0.4, 1.8)), ('face', F)),
    'conf_room': ('k_room', dict(L=4.5, D=3.5, wall='glass', room='conf', door=(0.9, 2.25)), ('face', O)),
    'huddle': ('k_huddle', {}, T), 'round_meet': ('k_round_meet', {}, O), 'conf_setup': ('k_conf_setup', {}, T), 'tv_cart': ('k_tv_cart', {}, T), 'mobile_wb': ('k_mobile_whiteboard', {}, F),
    'flipchart': ('k_flipchart', {}, F), 'reception2': ('k_reception2', {}, T), 'waiting_chairs': ('k_waiting_chairs', {}, T), 'copier': ('k_copier', {}, T), 'server_rack': ('k_server_rack', {}, T),
    'shredder': ('k_shredder', {}, O), 'mail_shelves': ('k_mail_shelves', {}, T), 'bulletin': ('k_bulletin', {}, T), 'lectern': ('k_lectern', {}, F), 'nap_pod': ('k_nap_pod', {}, F),
    # outdoor
    'patio_set': ('k_patio_set', {}, O), 'adirondack': ('k_adirondack', {}, F), 'grill': ('k_grill', {}, T), 'hammock': ('k_hammock', {}, T), 'fire_pit': ('k_fire_pit', {}, O),
    'herb_garden': ('k_herb_garden', {}, T), 'hot_tub': ('k_hot_tub', {}, O), 'lounger': ('k_lounger', {}, F), 'bike': ('k_bike', {}, T),
    # walls, partitions, doors
    'drywall': ('k_drywall', {}, T), 'drywall_navy': ('k_drywall', dict(color='#2f4a5e'), T), 'brick_half': ('k_brick_half', {}, T), 'half_wall_planter': ('k_half_wall_planter', {}, T),
    'glass_door': ('k_glass_door', {}, T), 'wood_door': ('k_wood_door', {}, T), 'folding_screen': ('k_folding_screen', {}, T), 'acoustic_panel': ('k_acoustic_panel', {}, T),
    'acoustic_grey': ('k_acoustic_panel', dict(color='#8c8a83'), T), 'shelf_divider': ('k_shelf_divider', {}, T), 'stanchions': ('k_stanchions', {}, T),
}
