"""The sport ids our menus use, and the feeds' ids they stand for.

Both frontends open a sport by its menu id. Most are Betfair's own; the rest are
made up (9999x), so a feed that sends Betfair's ids has to be translated.
"""

OTHER_ID = 99999
HORSE_ID = 7
GREYHOUND_ID = 4339
POLITICS_ID = 2378961
RACING = (HORSE_ID, GREYHOUND_ID)

# menu id: (name, the feed's ids for it)
MENU_SPORTS: dict[int, tuple[str, tuple[int, ...]]] = {
    4: ("Cricket", (4,)),
    1: ("Football", (1,)),
    2: ("Tennis", (2,)),
    HORSE_ID: ("Horse Racing", (7,)),
    GREYHOUND_ID: ("Greyhound Racing", (4339,)),
    99994: ("Kabaddi", (99994,)),
    POLITICS_ID: ("Politics", (2378961,)),
    7522: ("Basketball", (7522,)),
    7511: ("Baseball", (7511,)),
    99995: ("Table Tennis", (2593174, 20)),
    99996: ("Volleyball", (998917,)),
    99997: ("Ice Hockey", (7524,)),
    99988: ("Rugby", (5, 1477)),
    99987: ("Mixed Martial Arts", (26420387,)),
    99986: ("Darts", (3503,)),
    99985: ("Futsal", (29,)),
}

_MENU_ID = {feed_id: menu_id for menu_id, (_, ids) in MENU_SPORTS.items() for feed_id in ids}


def menu_sport(feed_id: int) -> int:
    """The menu a feed's sport is listed under; one without its own goes to Other."""
    if feed_id in MENU_SPORTS or 99990 <= feed_id <= 99999:
        return feed_id
    return _MENU_ID.get(feed_id, OTHER_ID)


def sport_name(menu_id: int, feed_name: str) -> str:
    """Our name for a menu sport; under Other, the sport's own."""
    return MENU_SPORTS[menu_id][0] if menu_id in MENU_SPORTS else feed_name or "Other"
