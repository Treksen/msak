-- =============================================================================
-- B · IMPORT  —  run in the NEW Supabase project (SQL Editor)
-- =============================================================================
-- 1. Run script A in the OLD project and copy the whole "export" cell.
-- 2. Paste it below, replacing PASTE_EXPORT_HERE (keep the $json$ markers).
-- 3. Run this whole script. The last result is a report: one row per member.
--
-- What it does for each member:
--   • Already registered here (same email or same account id)  → skipped, untouched.
--   • Otherwise → account created with their OLD PASSWORD, profile filled in,
--     marked as a confirmed member. A leader in the old system gets a pending
--     leader request (see Leader approvals). Nobody is made an admin.
--   • Campus matched by name; "meru university" → MUST; Kirinyaga University
--     (and Kirinyaga County, under CEMSA) is added if missing.
--   • A member who can't be imported (e.g. unknown campus, odd phone number) is
--     listed in the report with the reason; everyone else still goes in.
--
-- Safe to run again with a fresh export: only people not yet here are added.
-- =============================================================================

drop table if exists pg_temp.import_data;
create temporary table import_data as
select coalesce(d -> 0 -> 'export', d -> 'export', d) as data from (select $json$[
  {
    "export": [
      {
        "id": "27808a96-23c7-4f25-8689-9f46c7346b5e",
        "email": "kabugipeter664@gmail.com",
        "password": "$2a$10$ppqOOzcG3viLlJfZ89FOc.6wvf8oiSb5Fr6pWyBWsrwLOe2C1p5g6",
        "email_confirmed_at": "2026-11-17T10:35:22.116735+00:00",
        "created_at": "2026-11-17T10:35:22.086725+00:00",
        "full_name": "Eng Pheetah “Eng Pheetah” KABUGI THEURI",
        "gender": "Male",
        "phone": "0797270017",
        "institution": "meru university",
        "course": "computer science",
        "admission_year": 2023,
        "year_of_study": 3,
        "expected_completion_year": 2027,
        "terms_accepted_at": "2026-11-17T10:35:20.575+00:00",
        "profile_created_at": "2026-11-17T10:35:22.084839+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "28c1dbdd-a830-443c-b8c1-adc6bc4ddd3f",
        "email": "arnoldkiprotich50@gmail.com",
        "password": "$2a$10$68oBG0yiKmaSjNxO3..TGueiI9w9Y85D.LUUh4O7a37JgEq4wudYi",
        "email_confirmed_at": "2026-11-17T10:44:27.753656+00:00",
        "created_at": "2026-11-17T10:44:27.722327+00:00",
        "full_name": "arnold kiprotich",
        "gender": "Male",
        "phone": "0768705203",
        "institution": "Chuka University",
        "course": "computer science ",
        "admission_year": 2023,
        "year_of_study": 4,
        "expected_completion_year": 2027,
        "terms_accepted_at": "2026-11-17T10:44:26.194+00:00",
        "profile_created_at": "2026-11-17T10:44:27.720972+00:00",
        "leader_level": "national",
        "leader_position": "chairperson"
      },
      {
        "id": "4a3b476a-0e34-4ef4-98d1-393ab7162e35",
        "email": "srotich355@gmail.com",
        "password": "$2a$10$mNOzRKfoRXvoTYk7pQNiqeJYJpvThxhRCAXTt2wIctELEqziQndV2",
        "email_confirmed_at": "2026-11-17T12:31:11.954403+00:00",
        "created_at": "2026-11-17T12:31:11.906169+00:00",
        "full_name": "shem kipkirui rotich",
        "gender": "Male",
        "phone": "0700147480",
        "institution": "Machakos University",
        "course": "bsc in Electrical and electronics engineering",
        "admission_year": 2023,
        "year_of_study": 4,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-17T12:31:11.482+00:00",
        "profile_created_at": "2026-11-17T12:31:11.904134+00:00",
        "leader_level": "national",
        "leader_position": "chairperson"
      },
      {
        "id": "c8919476-07cc-440c-a5de-603cddd83d26",
        "email": "kiprotichcheruiyot61@gmail.com",
        "password": "$2a$10$i6sRDw72NujqpIww3jSdt.TV780JRpyDEoyAWnnG7HVbird.o3FNK",
        "email_confirmed_at": "2026-11-17T12:50:01.292776+00:00",
        "created_at": "2026-11-17T12:50:01.225141+00:00",
        "full_name": "kiprotich cheruiyot",
        "gender": "Male",
        "phone": "0793467633",
        "institution": "Mombasa Aviation Training Institute (MATI)",
        "course": "teaching",
        "admission_year": 2024,
        "year_of_study": 1,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-17T12:49:59.504+00:00",
        "profile_created_at": "2026-11-17T12:50:01.224019+00:00",
        "leader_level": "regional",
        "leader_position": "chairperson"
      },
      {
        "id": "5247e75d-a31e-4658-9360-dd8f1cb10cbb",
        "email": "ibrahimkirui6@gmail.com",
        "password": "$2a$10$cGVOpYYCr71P2efbX4i9l.QPv98gMX4gowAE8zfazpvaivfzIvHM6",
        "email_confirmed_at": "2026-11-17T14:53:50.546832+00:00",
        "created_at": "2026-11-17T14:53:50.476092+00:00",
        "full_name": "KIPROTICH KIRUI IBRAHIM",
        "gender": "Male",
        "phone": "+254714649394",
        "institution": "Alupe University",
        "course": "Bachelor of education science",
        "admission_year": 2023,
        "year_of_study": 4,
        "expected_completion_year": 2024,
        "terms_accepted_at": "2026-11-17T14:53:50.007+00:00",
        "profile_created_at": "2026-11-17T14:53:50.474303+00:00",
        "leader_level": "national",
        "leader_position": "Media chair"
      },
      {
        "id": "31b518e1-0ff0-4d71-bbb2-1e1e9e0410b5",
        "email": "gathegenjeri@gmail.com",
        "password": "$2a$10$ieLCymJ3zu2ga/tD4Dm9sO8FaAujrv89qFVV2dtxxRi0zHcs4f8wK",
        "email_confirmed_at": "2026-11-18T07:44:40.981017+00:00",
        "created_at": "2026-11-18T07:44:40.902625+00:00",
        "full_name": "Wambui Njeri",
        "gender": "Female",
        "phone": "+254758209203",
        "institution": "Tom Mboya University",
        "course": "Bachelor of education (special needs education with IT)",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-18T07:44:40.412+00:00",
        "profile_created_at": "2026-11-18T07:44:40.900467+00:00",
        "leader_level": "regional",
        "leader_position": "Assistant charitable chair"
      },
      {
        "id": "ef58c392-1647-4486-8a6a-cce698187169",
        "email": "tabithachepngetich2006@gmail.com",
        "password": "$2a$10$o8xUGP2cSeyS8BgUMWrlTuHtHkCaqoYeelc.oYCO3RR.5/7Iwzya.",
        "email_confirmed_at": "2026-11-18T12:08:02.681863+00:00",
        "created_at": "2026-11-18T12:08:02.626308+00:00",
        "full_name": "Tabitha Chepngetich",
        "gender": "Female",
        "phone": "0799252883",
        "institution": "Kenya Methodist University (KeMU)",
        "course": "Bachelors of science in medical laboratory sciences",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-18T12:08:02.166+00:00",
        "profile_created_at": "2026-11-18T12:08:02.621891+00:00",
        "leader_level": "regional",
        "leader_position": "Secretary"
      },
      {
        "id": "9bf936ca-2321-451f-a682-b0bd29cbd1a7",
        "email": "langatnathan2004@gmail.com",
        "password": "$2a$10$/zL1DaAsCE.iBTePThGd.uJ57sOCMgDHwpLqF67Bzrg9GCK4D8mda",
        "email_confirmed_at": "2026-11-18T12:32:41.926421+00:00",
        "created_at": "2026-11-18T12:32:41.884389+00:00",
        "full_name": "Nathan Langat",
        "gender": "Male",
        "phone": "0791047997",
        "institution": "Moi University (Main Campus, Annex Campus, Town Campus)",
        "course": "TED",
        "admission_year": 2023,
        "year_of_study": 4,
        "expected_completion_year": 2024,
        "terms_accepted_at": "2026-11-18T12:32:41.528+00:00",
        "profile_created_at": "2026-11-18T12:32:41.884073+00:00",
        "leader_level": "regional",
        "leader_position": "Tresurer"
      },
      {
        "id": "2453cf20-22c8-466f-9ed3-e02931605f35",
        "email": "chepngenodiana27@gmail.com",
        "password": "$2a$10$tEJAK7bhBT3a/53ATkK50uIn0eJe4vh2AYRwDQyiGEGZ3bKvqSpbO",
        "email_confirmed_at": "2026-11-18T13:00:44.744723+00:00",
        "created_at": "2026-11-18T13:00:44.668236+00:00",
        "full_name": "Diana Chepng'eno",
        "gender": "Female",
        "phone": "254700595968",
        "institution": "Kenya Medical Training College (KMTC) – Nyahururu Campus",
        "course": "Orthopaedics and Trauma Medicine",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2026,
        "terms_accepted_at": "2026-11-18T13:00:44.175+00:00",
        "profile_created_at": "2026-11-18T13:00:44.665633+00:00",
        "leader_level": "national",
        "leader_position": "Secretary"
      },
      {
        "id": "ae428d43-476d-4550-a328-703ff257c159",
        "email": "mutaiamos411@gmail.com",
        "password": "$2a$10$7p9HrZWLzaZ2CTBxKj//revRPKwIczDxf4mHB0OPBuEaa5fwMUIha",
        "email_confirmed_at": "2026-11-18T13:21:18.754117+00:00",
        "created_at": "2026-11-18T13:21:18.658373+00:00",
        "full_name": "mutai amos",
        "gender": "Male",
        "phone": "0769281530",
        "institution": "Meru University of Science and Technology (MUST)",
        "course": "English and literature",
        "admission_year": 2022,
        "year_of_study": 4,
        "expected_completion_year": 2023,
        "terms_accepted_at": "2026-11-18T13:21:18.151+00:00",
        "profile_created_at": "2026-11-18T13:21:18.65726+00:00",
        "leader_level": "national",
        "leader_position": "Chorus Master"
      },
      {
        "id": "cb3cf435-3678-419f-8925-e9cdd6ef3a1f",
        "email": "kipronorop.22@gmail.com",
        "password": "$2a$10$qIQOEi0iLkGX0oObA1bI5u9fPPm74o.8x4DRAghxkktlODEQ6RTP6",
        "email_confirmed_at": "2026-11-18T13:53:33.911665+00:00",
        "created_at": "2026-11-18T13:53:33.852784+00:00",
        "full_name": "Victor Kiprono Rop",
        "gender": "Male",
        "phone": "0785501202",
        "institution": "Technical University of Mombasa (TUM)",
        "course": "Bachelor of Science in Mathematics and Computer Science",
        "admission_year": 2023,
        "year_of_study": 3,
        "expected_completion_year": 2025,
        "terms_accepted_at": "2026-11-18T13:53:33.37+00:00",
        "profile_created_at": "2026-11-18T13:53:33.851132+00:00",
        "leader_level": "regional",
        "leader_position": "Chairperson"
      },
      {
        "id": "97796696-2deb-4bd7-a83d-4ba8467907f0",
        "email": "haronkipkoech32@gmail.com",
        "password": "$2a$10$CWlBDe/ZV.I3dihc2iwp3evnDGAkR6KLyHHgrL7K3QA4B93e5rLYi",
        "email_confirmed_at": "2026-11-18T14:05:31.403783+00:00",
        "created_at": "2026-11-18T14:05:31.352966+00:00",
        "full_name": "HARON KIPKOECH",
        "gender": "Male",
        "phone": "0715436707",
        "institution": "Tharaka University",
        "course": "Education",
        "admission_year": 2023,
        "year_of_study": 4,
        "expected_completion_year": 2024,
        "terms_accepted_at": "2026-11-18T14:05:30.854+00:00",
        "profile_created_at": "2026-11-18T14:05:31.351049+00:00",
        "leader_level": "national",
        "leader_position": "Organizing secretary"
      },
      {
        "id": "70216b06-a2e5-4b86-912c-d5e20d52119f",
        "email": "michaelmuthure@gmail.com",
        "password": "$2a$10$EejUIgCSYmGK3Il6U24vA.ke2PH7eOw2M53Khv3yOGIyshxYhSaoG",
        "email_confirmed_at": "2026-11-18T14:43:37.9046+00:00",
        "created_at": "2026-11-18T14:43:37.78557+00:00",
        "full_name": "Michael Muthure",
        "gender": "Male",
        "phone": "0718487988",
        "institution": "Tharaka University",
        "course": "Bachelor of education",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-18T14:43:37.113+00:00",
        "profile_created_at": "2026-11-18T14:43:37.776554+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "b26fe414-0831-4a29-a62a-997015a7f696",
        "email": "kipronocheruiyot085@gmail.com",
        "password": "$2a$10$8GDq5WwdwY/jljrZWoiwzeRPmTwHn3rjnXwbfq792NqiD4pQrQp1a",
        "email_confirmed_at": "2026-11-18T15:29:30.65918+00:00",
        "created_at": "2026-11-18T15:29:30.588605+00:00",
        "full_name": "Nehemiah Kiprono",
        "gender": "Male",
        "phone": "0729794085",
        "institution": "University of Eldoret (UoE)",
        "course": "Agricultural Education",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2026,
        "terms_accepted_at": "2026-11-18T15:29:30.105+00:00",
        "profile_created_at": "2026-11-18T15:29:30.58593+00:00",
        "leader_level": "regional",
        "leader_position": "Chairperson"
      },
      {
        "id": "5d0ff7f0-730f-45b1-ae10-1aa04723f8af",
        "email": "rolandogarza410@gmail.com",
        "password": "$2a$10$6WoLoNjOv4wYoQ79FR9iRufFrrworTLXbSvrwCk5yzE3fugX/t8KC",
        "email_confirmed_at": "2026-11-19T22:03:18.332199+00:00",
        "created_at": "2026-11-19T22:03:18.28959+00:00",
        "full_name": "rolando garza",
        "gender": "Female",
        "phone": "+2545052419980",
        "institution": "Othaya Teachers Training College",
        "course": "computer",
        "admission_year": 2023,
        "year_of_study": 2,
        "expected_completion_year": 2027,
        "terms_accepted_at": "2026-11-19T22:03:17.824+00:00",
        "profile_created_at": "2026-11-19T22:03:18.288456+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "66c08614-7e67-41ec-bbf8-bfb20755d551",
        "email": "dovstoevsky1@gmail.com",
        "password": "$2a$10$vxMfPQ8kdfNfGPtELq8keOsExcJjv8d8rCQiRKD.BbYKs5ryJquye",
        "email_confirmed_at": "2026-11-19T22:03:42.327342+00:00",
        "created_at": "2026-11-19T22:03:42.294032+00:00",
        "full_name": "Lazarus",
        "gender": "Male",
        "phone": "0769387312",
        "institution": "Rongo University",
        "course": "computer",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2029,
        "terms_accepted_at": "2026-11-19T22:03:41.905+00:00",
        "profile_created_at": "2026-11-19T22:03:42.290975+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "3a3fdd47-f346-419b-b8b3-3903d280cf7f",
        "email": "chepkemoidorcas4106@gmail.com",
        "password": "$2a$10$qSfIMCDn9TcZIuJs/PADGu2MO/hkMPGiGmWaZ1P2L4x/fH36fUUwC",
        "email_confirmed_at": "2026-11-19T23:30:58.151572+00:00",
        "created_at": "2026-11-19T23:30:58.031397+00:00",
        "full_name": "Chepkemoi Dorcas",
        "gender": "Female",
        "phone": "0728574218",
        "institution": "Jomo Kenyatta University of Agriculture and Technology (JKUAT)",
        "course": "BSC GIS",
        "admission_year": 2023,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-19T23:30:57.396+00:00",
        "profile_created_at": "2026-11-19T23:30:58.029488+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "f5c29f6d-ac46-4cf4-82dd-49f3d03b4def",
        "email": "nkiprono461@gmail.com",
        "password": "$2a$10$SG7RtpOZpzTQUpCM7wKiX.XmhRE8kuhZv8xgao99rrtbCEiCJBiA.",
        "email_confirmed_at": "2026-11-20T04:42:35.162178+00:00",
        "created_at": "2026-11-20T04:42:35.065974+00:00",
        "full_name": "NEHEMIAH KIPRONO",
        "gender": "Male",
        "phone": "0729861621",
        "institution": "Chuka University",
        "course": "BCOM",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-20T04:42:34.538+00:00",
        "profile_created_at": "2026-11-20T04:42:35.063881+00:00",
        "leader_level": "regional",
        "leader_position": "Charitable"
      },
      {
        "id": "fbd30990-0790-4642-b61b-3c8b1f5374d2",
        "email": "bettm6464@gmail.com",
        "password": "$2a$10$zwpPASKiFS5jv7YFfgTBAebi9rLjVJSMCUjLeM4nILR2W94igp0tC",
        "email_confirmed_at": "2026-11-20T05:41:17.229005+00:00",
        "created_at": "2026-11-20T05:41:17.134415+00:00",
        "full_name": "Mercy Bett",
        "gender": "Female",
        "phone": "0768806413",
        "institution": "Chuka University",
        "course": "Education",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2029,
        "terms_accepted_at": "2026-11-20T05:41:16.499+00:00",
        "profile_created_at": "2026-11-20T05:41:17.132292+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "db182721-98d7-465b-8858-2c7ef80b6b62",
        "email": "bcherono807@gmail.com",
        "password": "$2a$10$Xnsb9VYQoZWieVcMgRh3d.bscd7kyY4Lu.MBhX6V7NNflJ4bDcyLu",
        "email_confirmed_at": "2026-11-20T05:46:26.323803+00:00",
        "created_at": "2026-11-20T05:46:26.247243+00:00",
        "full_name": "Cherono Brenda",
        "gender": "Female",
        "phone": "+254759109944",
        "institution": "Meru University of Science and Technology (MUST)",
        "course": "Bachelor of Education technology (Electrical and electronics engineering)",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-20T05:46:25.724+00:00",
        "profile_created_at": "2026-11-20T05:46:26.243692+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "44a62c92-3f6e-4eae-afcf-6ad03cea6cd1",
        "email": "ckipruto423@gmail.com",
        "password": "$2a$10$7L2mRDLiCJdFZrybXfRBoesGnDGUjYgLSeC2nNsXITIsm0bEk.XFO",
        "email_confirmed_at": "2026-11-22T07:06:07.92588+00:00",
        "created_at": "2026-11-22T07:06:07.846177+00:00",
        "full_name": "Collins Kipruto",
        "gender": "Male",
        "phone": "254706205522",
        "institution": "Chuka University",
        "course": "Agribusiness Management",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2029,
        "terms_accepted_at": "2026-11-22T07:06:07.39+00:00",
        "profile_created_at": "2026-11-22T07:06:07.844674+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "0f3cd72b-ad26-4c67-9ca0-6256c5bd0097",
        "email": "kimelielphas54@gmail.com",
        "password": "$2a$10$MUSif4Cxk9OE/b44eieuneqm.dTzEvXXYpxQIBJ8N.9f/v0SAE8oq",
        "email_confirmed_at": "2026-11-22T07:13:36.648668+00:00",
        "created_at": "2026-11-22T07:13:36.536282+00:00",
        "full_name": "Elphas Kimeli Rop",
        "gender": "Male",
        "phone": "+966723640558",
        "institution": "Chuka University",
        "course": "Cs",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-22T07:13:35.733+00:00",
        "profile_created_at": "2026-11-22T07:13:36.533674+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "1b627079-4aed-4399-8357-e6ce1d1d5cfb",
        "email": "rayvonthuo@gmail.com",
        "password": "$2a$10$bb7IRlzsxHxPZnnS/lq7w.2pX7JfEE.W65ReEQu.xgHsZyw35CLlW",
        "email_confirmed_at": "2026-11-22T07:30:30.699044+00:00",
        "created_at": "2026-11-22T07:30:30.657025+00:00",
        "full_name": "Rayvon Thuo",
        "gender": "Male",
        "phone": "+254742046171",
        "institution": "Chuka University",
        "course": "BSC ELECTRICAL AND ELECTRONICS ENGINEERING",
        "admission_year": 2023,
        "year_of_study": 4,
        "expected_completion_year": 2026,
        "terms_accepted_at": "2026-11-22T07:30:30.195+00:00",
        "profile_created_at": "2026-11-22T07:30:30.654762+00:00",
        "leader_level": "regional",
        "leader_position": "Chairperson"
      },
      {
        "id": "ea0ee55e-8c43-4afe-b117-cc8fad654c65",
        "email": "gichigograce67@gmail.com",
        "password": "$2a$10$/jiULtzXdAiAtskaV03wPubhdjiSZvP0IjAJ5jtfpv9nGXM7CqAzW",
        "email_confirmed_at": "2026-11-24T18:18:00.712748+00:00",
        "created_at": "2026-11-24T18:18:00.655778+00:00",
        "full_name": "Grace Gichigo",
        "gender": "Female",
        "phone": "0704559307",
        "institution": "Karatina University",
        "course": "Education Mat/Business",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-24T18:18:00.155+00:00",
        "profile_created_at": "2026-11-24T18:18:00.653521+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "2878a2b4-0827-4097-9908-43d8eb71a42e",
        "email": "antonyclaude379@gmail.com",
        "password": "$2a$10$FKOxx8Jymqmym5dwxVD5ZuD9J4GcYyGZmjwkwsRwedRtcBbRST9H.",
        "email_confirmed_at": "2026-11-24T18:19:22.031055+00:00",
        "created_at": "2026-11-24T18:19:21.999936+00:00",
        "full_name": "Kevin Kipkirui Ngeno",
        "gender": "Male",
        "phone": "0707329196",
        "institution": "Karatina University",
        "course": "Bachelor of Education Science, Mathematics and Chemistry",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2029,
        "terms_accepted_at": "2026-11-24T18:19:21.553+00:00",
        "profile_created_at": "2026-11-24T18:19:21.998692+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "2f266318-a2c0-4f79-aaf5-1938b054b284",
        "email": "laron9690@gmail.com",
        "password": "$2a$10$krlRpf3FaKBwHHIn8jR.qulGQhjoM6/57cfj3oETigoipWN.lGIAK",
        "email_confirmed_at": "2026-11-24T18:21:55.097084+00:00",
        "created_at": "2026-11-24T18:21:55.029786+00:00",
        "full_name": "ARON KIPROTICH lANGAT",
        "gender": "Male",
        "phone": "0792916191",
        "institution": "Karatina University",
        "course": "Bachelor of arts with education",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2029,
        "terms_accepted_at": "2026-11-24T18:21:54.584+00:00",
        "profile_created_at": "2026-11-24T18:21:55.027629+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "001e5a18-734e-453c-a4f0-e4e3a26f97a7",
        "email": "kalipsopripson@gmail.com",
        "password": "$2a$10$gE5Xpq7BgWrhYTVqB1fTkuDIq2w.JOyw8XGaDno5DV31oKEOy.wuy",
        "email_confirmed_at": "2026-11-24T18:22:50.651402+00:00",
        "created_at": "2026-11-24T18:22:50.617189+00:00",
        "full_name": "Kalipso Pripson",
        "gender": "Male",
        "phone": "+254741377496",
        "institution": "Karatina University",
        "course": "Arts",
        "admission_year": 2022,
        "year_of_study": 4,
        "expected_completion_year": 2026,
        "terms_accepted_at": "2026-11-24T18:22:50.251+00:00",
        "profile_created_at": "2026-11-24T18:22:50.616085+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "acf075aa-d906-4cc1-9fad-3afab021ed17",
        "email": "rachaelnickson97@gmail.com",
        "password": "$2a$10$y5fOGV1Q9QthojiitBXyoOy1jiqq7bXwgUQ1r2M8IeJ/BEdNJW4dS",
        "email_confirmed_at": "2026-11-24T18:23:18.227268+00:00",
        "created_at": "2026-11-24T18:23:18.21948+00:00",
        "full_name": "Rachael wambui Ruoro",
        "gender": "Female",
        "phone": "0745564977",
        "institution": "Karatina University",
        "course": "Bachelor of education science",
        "admission_year": 2026,
        "year_of_study": 1,
        "expected_completion_year": 2030,
        "terms_accepted_at": "2026-11-24T18:23:18.065+00:00",
        "profile_created_at": "2026-11-24T18:23:18.219138+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "f3a641c2-d09a-4a78-9d10-f9bac3333d6c",
        "email": "elkanahkibet4@gmail.com",
        "password": "$2a$10$J3fBSfn10HYndgBEMpeogOTtnQjM7IT0V.G3Os0XOl7FfAsfcICDq",
        "email_confirmed_at": "2026-11-24T18:25:05.533546+00:00",
        "created_at": "2026-11-24T18:25:05.472442+00:00",
        "full_name": "Myahudi Mteule",
        "gender": "Male",
        "phone": "+254115179026",
        "institution": "Karatina University",
        "course": "Bachelor of education ( Science)",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2029,
        "terms_accepted_at": "2026-11-24T18:25:04.946+00:00",
        "profile_created_at": "2026-11-24T18:25:05.471175+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "fa36c2b8-13ae-4f70-ad74-d752e65dfbd1",
        "email": "muriukijames081@gmail.com",
        "password": "$2a$10$XoeuPEu6WFVfrQBwuOEmYuD7/A9SGY.0.Vr/vSXndpk4M93xvJgRS",
        "email_confirmed_at": "2026-11-24T18:51:17.464452+00:00",
        "created_at": "2026-11-24T18:51:17.396835+00:00",
        "full_name": "James Muriuki",
        "gender": "Male",
        "phone": "+254116458439",
        "institution": "Murang'a University of Technology (MUT)",
        "course": "Bachelor of education science",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2029,
        "terms_accepted_at": "2026-11-24T18:51:16.799+00:00",
        "profile_created_at": "2026-11-24T18:51:17.395777+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "d1902377-f261-4990-a6c1-b2cf19943066",
        "email": "jndunroge1@gmail.com",
        "password": "$2a$10$hVv2ffPNP7CrEa2fSqtwEexFspKbK76A8LLVrtm9yBJPJ/K63TE.a",
        "email_confirmed_at": "2026-11-24T18:59:02.534726+00:00",
        "created_at": "2026-11-24T18:59:02.456524+00:00",
        "full_name": "Joseph Njoroge",
        "gender": "Male",
        "phone": "+254758429435",
        "institution": "Murang'a University of Technology (MUT)",
        "course": "Mech eng",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-24T18:59:01.967+00:00",
        "profile_created_at": "2026-11-24T18:59:02.454581+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "b3f19e37-a7f1-4af8-9fe4-43bccc016e0b",
        "email": "amoskipkoech119@gmail.com",
        "password": "$2a$10$raT3mYy5D06neD0MrrRp6upddPutHp6JSweOU8zMPHOWzD41ewnbC",
        "email_confirmed_at": "2026-11-24T19:10:04.552501+00:00",
        "created_at": "2026-11-24T19:10:04.496404+00:00",
        "full_name": "Chelule",
        "gender": "Male",
        "phone": "786173715",
        "institution": "Karatina University",
        "course": "Beda",
        "admission_year": 2023,
        "year_of_study": 4,
        "expected_completion_year": 2027,
        "terms_accepted_at": "2026-11-24T19:10:04.02+00:00",
        "profile_created_at": "2026-11-24T19:10:04.493284+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "a5fa72eb-de99-4fa2-896a-c71440ae642c",
        "email": "johnkamande3544@gmail.com",
        "password": "$2a$10$03zHlEfWU8T8rBxPNvs0ve.46kdLb9MzLD4OxiRhJOVSURXQi7ALG",
        "email_confirmed_at": "2026-11-24T19:14:40.070321+00:00",
        "created_at": "2026-11-24T19:14:39.997456+00:00",
        "full_name": "Mwangi John",
        "gender": "Male",
        "phone": "0792133198",
        "institution": "Murang'a University of Technology (MUT)",
        "course": "Bachelor of Technology",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-24T19:14:39.492+00:00",
        "profile_created_at": "2026-11-24T19:14:39.995439+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "cc0e000c-bfba-4caf-ac28-3eb265120935",
        "email": "rotichmike02@gmail.com",
        "password": "$2a$10$Cgh2MoEC80APbPm3x.S/luVUJAlakfmPlhvRyks4kOg1wb2iI8m1m",
        "email_confirmed_at": "2026-11-24T19:31:00.40689+00:00",
        "created_at": "2026-11-24T19:31:00.353039+00:00",
        "full_name": "Mike kibet rotich",
        "gender": "Male",
        "phone": "0742430885",
        "institution": "Murang'a University of Technology (MUT)",
        "course": "Bachelor of technology in electrical and Electronics engineering",
        "admission_year": 2023,
        "year_of_study": 6,
        "expected_completion_year": 2027,
        "terms_accepted_at": "2026-11-24T19:30:59.883+00:00",
        "profile_created_at": "2026-11-24T19:31:00.351633+00:00",
        "leader_level": "institutional",
        "leader_position": "Chairperson"
      },
      {
        "id": "87434c7c-3a0f-4982-b403-990e05999213",
        "email": "mchepkirui991@gmail.com",
        "password": "$2a$10$eXF./yOvXSIzuQ08Id/b7.WInoU3dbv0/k0zg7Zf.06iW36XO3Fiu",
        "email_confirmed_at": "2026-11-25T03:24:14.317923+00:00",
        "created_at": "2026-11-25T03:24:14.234646+00:00",
        "full_name": "Maritim Mercy Chepkurui",
        "gender": "Female",
        "phone": "0768942841",
        "institution": "Karatina University",
        "course": "Bachelor of science in Agriculture Extension with Education",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-25T03:24:13.68+00:00",
        "profile_created_at": "2026-11-25T03:24:14.23345+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "27575b88-7990-480f-b91b-46db86f62496",
        "email": "ykpeterfrankson.kib@gmail.com",
        "password": "$2a$10$Q8D2YFdv/qH7Vt5cIO5sSe6YFplYqIIMxcdhv0NlDi8JoIeEU6Wdu",
        "email_confirmed_at": "2026-11-25T05:56:51.960751+00:00",
        "created_at": "2026-11-25T05:56:51.84267+00:00",
        "full_name": "YK PETERFRANKSON",
        "gender": "Male",
        "phone": "0798038752",
        "institution": "Sot Technical Training Institute",
        "course": "GENERAL AGRICULTURE",
        "admission_year": 2023,
        "year_of_study": 3,
        "expected_completion_year": 2026,
        "terms_accepted_at": "2026-11-25T05:56:51.251+00:00",
        "profile_created_at": "2026-11-25T05:56:51.84071+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "b0bb1052-8726-45e7-9212-59c41dcfcd6a",
        "email": "kimujoash@gmail.com",
        "password": "$2a$10$VC4JYqxq1KRRM/w8R/cGf.Wtx67MS562xV1yR/WSaLhqvN9pswknW",
        "email_confirmed_at": "2026-11-25T16:24:39.999019+00:00",
        "created_at": "2026-11-25T16:24:39.930923+00:00",
        "full_name": "Abraham Abuu",
        "gender": "Male",
        "phone": "+254719481359",
        "institution": "Chuka University",
        "course": "Education",
        "admission_year": 2023,
        "year_of_study": 4,
        "expected_completion_year": 2027,
        "terms_accepted_at": "2026-11-25T16:24:39.451+00:00",
        "profile_created_at": "2026-11-25T16:24:39.929077+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "b0de29a7-d6d9-4ec8-a195-d17af39a3c1b",
        "email": "hchemutai52@gmail.com",
        "password": "$2a$10$lY8MHkZaBepuUFQMnnlCxenlEWT3X24OFcPJRDmHS2byVoZM9Los6",
        "email_confirmed_at": "2026-11-26T16:30:29.091331+00:00",
        "created_at": "2026-11-26T16:30:29.02373+00:00",
        "full_name": "Hilda chemutai",
        "gender": "Female",
        "phone": "0141129304",
        "institution": "Karatina University",
        "course": "Pure and applied sciences with education",
        "admission_year": 2026,
        "year_of_study": 1,
        "expected_completion_year": 2030,
        "terms_accepted_at": "2026-11-26T16:30:28.733+00:00",
        "profile_created_at": "2026-11-26T16:30:29.01948+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "6e803daf-b85a-4175-be75-c4444b1781b9",
        "email": "shanicechepkoech@gmail.com",
        "password": "$2a$10$OjubFRvODNhKL4a62jS4sOGJOMd9RBYXhLYdIFm5npAANMaXYzvsO",
        "email_confirmed_at": "2026-11-29T11:23:37.933202+00:00",
        "created_at": "2026-11-29T11:23:37.856584+00:00",
        "full_name": "Shineis Chepkoech",
        "gender": "Female",
        "phone": "0748001750",
        "institution": "Kenya Utalii College – Mombasa Campus",
        "course": "Clinical medicine and surgery",
        "admission_year": 2023,
        "year_of_study": 3,
        "expected_completion_year": 2029,
        "terms_accepted_at": "2026-11-29T11:23:37.29+00:00",
        "profile_created_at": "2026-11-29T11:23:37.850897+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "bb0ceffd-b3c0-4dbc-8272-66a687df65dd",
        "email": "aaronruto39@gmail.com",
        "password": "$2a$10$UqAxcH/hvUflGUto0eML/exFq/P5vWMeFzSjyIy8f9FUVidHOCUVa",
        "email_confirmed_at": "2026-11-29T11:27:17.438798+00:00",
        "created_at": "2026-11-29T11:27:17.343947+00:00",
        "full_name": "Aaron kipronoh Rutoh",
        "gender": "Male",
        "phone": "+254715163230",
        "institution": "South Eastern Kenya University (SEKU - Main Campus, Kwa Vonza)",
        "course": "B ED SCIENCE",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2029,
        "terms_accepted_at": "2026-11-29T11:27:16.836+00:00",
        "profile_created_at": "2026-11-29T11:27:17.341439+00:00",
        "leader_level": "regional",
        "leader_position": "Vice chairman"
      },
      {
        "id": "7954c2b1-bd5e-456d-8177-3c7c3137d469",
        "email": "isaackoech463@gmail.com",
        "password": "$2a$10$YUuP1kEgs4GDi0WQ42Bs2uABOh20lekmLzXxwpsoggT/cPRydYyr2",
        "email_confirmed_at": "2026-11-29T11:32:45.850277+00:00",
        "created_at": "2026-11-29T11:32:45.807467+00:00",
        "full_name": "Isaac Koech",
        "gender": "Male",
        "phone": "0792206563",
        "institution": "Moi University (Main Campus, Annex Campus, Town Campus)",
        "course": "Bachelor of Arts",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-29T11:32:45.382+00:00",
        "profile_created_at": "2026-11-29T11:32:45.805766+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "114bef2b-a9ce-4a65-9777-9dc63b6a6cd7",
        "email": "bettamos2023@gmail.com",
        "password": "$2a$10$Xg82V9k2Pht/UsPSXrAa3.bNJScDzc97KqsCxGUo3LiTZgoRO0sb2",
        "email_confirmed_at": "2026-11-29T11:36:21.529208+00:00",
        "created_at": "2026-11-29T11:36:21.469377+00:00",
        "full_name": "Bett kiprono amos",
        "gender": "Male",
        "phone": "0790707447",
        "institution": "Kirinyaga University",
        "course": "Education",
        "admission_year": 2023,
        "year_of_study": 4,
        "expected_completion_year": 2027,
        "terms_accepted_at": "2026-11-29T11:36:21.013+00:00",
        "profile_created_at": "2026-11-29T11:36:21.467402+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "5ed05652-7542-4089-8a19-aaac836fe884",
        "email": "alfayokiprotich2@gmail.com",
        "password": "$2a$10$S8maz2nHwUTgBW9hXkf8lO4bDSJwP0RKIfVdjioB4uG8VXOIQqMJ2",
        "email_confirmed_at": "2026-11-29T12:10:00.493316+00:00",
        "created_at": "2026-11-29T12:10:00.3996+00:00",
        "full_name": "Alfayo Ronoh",
        "gender": "Male",
        "phone": "0728816754",
        "institution": "Kirinyaga University",
        "course": "BACHELOR OF EDUCATION SCIENCE",
        "admission_year": 2023,
        "year_of_study": 4,
        "expected_completion_year": 2027,
        "terms_accepted_at": "2026-11-29T12:09:59.852+00:00",
        "profile_created_at": "2026-11-29T12:10:00.397733+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "e2ad8583-c2de-422d-b865-4a08eea866f1",
        "email": "beninachepkirui24@gmail.com",
        "password": "$2a$10$XAztukADfaJD/ek/QCS6v.RwCeSYnKHld4BLdQLt6EPuFeMvtNtDy",
        "email_confirmed_at": "2026-11-29T12:16:27.984654+00:00",
        "created_at": "2026-11-29T12:16:27.918524+00:00",
        "full_name": "BENINA CHEPKIRUI",
        "gender": "Female",
        "phone": "0726962451",
        "institution": "Moi University (Main Campus, Annex Campus, Town Campus)",
        "course": "Education",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-29T12:16:27.407+00:00",
        "profile_created_at": "2026-11-29T12:16:27.916013+00:00",
        "leader_level": "regional",
        "leader_position": "Choir mistress"
      },
      {
        "id": "3ad96daa-0361-4ec2-a422-a6950224c186",
        "email": "bismarckrotich519@gmail.com",
        "password": "$2a$10$BbZmi1VMjpIv0CtuBrCB7.rn4ulJNbnncsieGk6hT0cFgMh1Nh/iq",
        "email_confirmed_at": "2026-11-29T13:19:31.788936+00:00",
        "created_at": "2026-11-29T13:19:31.727267+00:00",
        "full_name": "Bismarck Rotich",
        "gender": "Male",
        "phone": "0704503691",
        "institution": "Moi University (Main Campus, Annex Campus, Town Campus)",
        "course": "EDG",
        "admission_year": 2025,
        "year_of_study": 2,
        "expected_completion_year": 2029,
        "terms_accepted_at": "2026-11-29T13:19:31.216+00:00",
        "profile_created_at": "2026-11-29T13:19:31.724706+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "19ad4acb-cf82-4bf9-9e04-145f3535f7e0",
        "email": "patriciachemutai2006@gmail.com",
        "password": "$2a$10$Asy8cfdBzSpsema5YT6ln.W7aXDb59laOMoR.8DcqZwcjKDyg6A3S",
        "email_confirmed_at": "2026-11-29T14:01:15.002915+00:00",
        "created_at": "2026-11-29T14:01:14.919289+00:00",
        "full_name": "Patricia Chemutai",
        "gender": "Female",
        "phone": "0797450367",
        "institution": "Bureti Technical Training Institute",
        "course": "Office administrator",
        "admission_year": 2025,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-29T14:01:14.569+00:00",
        "profile_created_at": "2026-11-29T14:01:14.917288+00:00",
        "leader_level": null,
        "leader_position": null
      },
      {
        "id": "c2d5d5df-d106-4a69-a253-d1f08046997a",
        "email": "kipropellius@gmail.com",
        "password": "$2a$10$ioCwWLkSQTtBApFrIFa.7edpa/V2miohEo6k6Bve.wVcO1ais8iFW",
        "email_confirmed_at": "2026-11-29T14:40:06.767041+00:00",
        "created_at": "2026-11-29T14:40:06.648929+00:00",
        "full_name": "Kiprop.  Elias ",
        "gender": "Male",
        "phone": "0706803329",
        "institution": "Moi University (Main Campus, Annex Campus, Town Campus)",
        "course": "Social  Work and community development",
        "admission_year": 2024,
        "year_of_study": 3,
        "expected_completion_year": 2028,
        "terms_accepted_at": "2026-11-29T14:40:06.18+00:00",
        "profile_created_at": "2026-11-29T14:40:06.644582+00:00",
        "leader_level": null,
        "leader_position": null
      }
    ],
    "members": 47
  }
]$json$::jsonb as d) pasted;

drop table if exists pg_temp.import_report;
create temporary table import_report (
  email text,
  full_name text,
  result text,
  detail text
);

do $import$
declare
  m jsonb;
  v_id uuid;
  v_email text;
  v_inst bigint;
  v_level text;
  v_pos text;
  v_phone text;
  v_assoc smallint;
  v_county bigint;
  v_old_campus text;
begin
  if (select data from import_data) is null or jsonb_typeof((select data from import_data)) <> 'array' then
    raise exception 'Paste the export from script A in place of PASTE_EXPORT_HERE.';
  end if;

  -- Kirinyaga University isn't in the starting directory: add it (CEMSA, Kirinyaga County) if a member needs it.
  if exists (
       select 1 from jsonb_array_elements((select data from import_data)) e
       where lower(regexp_replace(e ->> 'institution', '[^a-zA-Z0-9]', '', 'g')) = 'kirinyagauniversity')
     and not exists (
       select 1 from public.institutions
       where lower(regexp_replace(name, '[^a-zA-Z0-9]', '', 'g')) = 'kirinyagauniversity') then
    select id into v_assoc from public.associations where code = 'CEMSA';
    if v_assoc is null then
      raise exception 'Association CEMSA not found — check the directory before importing.';
    end if;
    insert into public.counties (association_id, name) values (v_assoc, 'Kirinyaga')
      on conflict (association_id, name) do nothing;
    select id into v_county from public.counties where association_id = v_assoc and name = 'Kirinyaga';
    insert into public.institutions (county_id, name) values (v_county, 'Kirinyaga University')
      on conflict (county_id, name) do nothing;
  end if;

  for m in select * from jsonb_array_elements((select data from import_data)) loop
    v_id := (m ->> 'id')::uuid;
    v_email := lower(btrim(m ->> 'email'));
    v_old_campus := m ->> 'institution';

    -- already here?
    if exists (select 1 from auth.users where id = v_id or lower(email) = v_email) then
      insert into import_report values (v_email, m ->> 'full_name', 'skipped', 'Already registered in the new portal');
      continue;
    end if;

    -- campus: exact name (ignoring case, spaces and punctuation), plus known aliases
    select i.id into v_inst
    from public.institutions i
    where lower(regexp_replace(i.name, '[^a-zA-Z0-9]', '', 'g'))
        = lower(regexp_replace(
            case lower(btrim(v_old_campus))
              when 'meru university' then 'Meru University of Science and Technology (MUST)'
              else v_old_campus
            end, '[^a-zA-Z0-9]', '', 'g'))
    limit 1;
    if v_inst is null then
      insert into import_report values (v_email, m ->> 'full_name', 'NOT IMPORTED', 'Campus not found: ' || coalesce(v_old_campus, '(none)'));
      continue;
    end if;

    -- leader claim → pending request (needs a valid level and a 2–100 character position)
    v_level := nullif(m ->> 'leader_level', '');
    if v_level not in ('institutional', 'regional', 'national') then
      v_level := null;
    end if;
    v_pos := nullif(btrim(coalesce(m ->> 'leader_position', '')), '');
    if v_level is not null and (v_pos is null or length(v_pos) < 2) then
      v_pos := 'Leader';
    end if;

    -- keep only characters the phone check accepts
    v_phone := btrim(regexp_replace(coalesce(m ->> 'phone', ''), '[^0-9+ ()-]', '', 'g'));

    begin
      -- the account (old password hash, already confirmed). The sign-up trigger builds the profile
      -- and any leader request from raw_user_meta_data, exactly as for a normal registration.
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change,
        raw_app_meta_data, raw_user_meta_data
      ) values (
        '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email, m ->> 'password',
        coalesce((m ->> 'email_confirmed_at')::timestamptz, now()),
        coalesce((m ->> 'created_at')::timestamptz, now()), now(),
        '', '', '', '',
        '{"provider": "email", "providers": ["email"]}'::jsonb,
        jsonb_build_object(
          'full_name',                btrim(m ->> 'full_name'),
          'gender',                   initcap(btrim(m ->> 'gender')),
          'phone',                    v_phone,
          'institution_id',           v_inst,
          'course',                   btrim(m ->> 'course'),
          'admission_year',           (m ->> 'admission_year')::int,
          'year_of_study',            (m ->> 'year_of_study')::int,
          'expected_completion_year', (m ->> 'expected_completion_year')::int,
          'terms_accepted_at',        m ->> 'terms_accepted_at',
          'leader_level',             v_level,
          'leader_position',          case when v_level is not null then v_pos end
        )
      );

      -- email sign-in identity (needed for password login)
      insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
      values (
        v_id::text, v_id,
        jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
        'email', now(), now()
      );

      -- confirmed member, with their original join date
      update public.profiles
         set verification = 'verified',
             verified_at = now(),
             verification_note = 'Imported from the previous MSAK portal',
             created_at = coalesce((m ->> 'profile_created_at')::timestamptz, created_at)
       where id = v_id;

      if not found then
        raise exception 'profile was not created';
      end if;

      insert into import_report values (
        v_email, m ->> 'full_name', 'imported',
        (select name from public.institutions where id = v_inst)
          || case when v_level is not null then ' · leader request: ' || v_pos || ' (' || v_level || ')' else '' end
      );
    exception when others then
      insert into import_report values (v_email, m ->> 'full_name', 'NOT IMPORTED', sqlerrm);
    end;
  end loop;
end
$import$;

-- Report: problems first, then imported, then skipped
select result, full_name, email, detail
from import_report
order by case result when 'NOT IMPORTED' then 0 when 'imported' then 1 else 2 end, full_name;
