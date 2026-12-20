/* Projects: newest first. photos = Drive links (3 to 8 is plenty). url = link to that client's full gallery site.
   recent:true puts it in the rolling bar and the home page. badge:"..." changes its tag in the bar.
   blurb = the short story on the album page. Leave it "" and that part simply does not show.
   videos = optional, up to 2 films per project, from Google Drive (export as MP4 / H.264 so every browser can play it):
       videos:[{video:"Drive link", title:"Teaser", thumb:"Drive link of a photo", feature:true}]
     video   = the film.   title = optional name (the project name is used if empty).
     thumb   = optional picture shown before playing (any photo in Drive). Leave "" and the film's own first frame is used.
     feature = false keeps it off the Featured films strip and page (it still shows on its own album page).
     A project with no videos looks exactly as before, no empty space. */
var PROJECTS = [
  {id:"p1",title:"Edha Eloise's Baptism",cat:"Christening",date:"2026-09-27",tags:["Photo"],blurb:"",url:"https://sites.google.com/view/edhaeloise-baptism-excel/home",photos:["1BsWI5C9SPxQq0bEdzEQEgwLyln_FQEsQ", "1iNX946Wqevpn2LGNUBdeAhqi-uXk--UE", "1ftUTYi22uG3NYQhek0VRVPYWaneA3uBW", "1rnHX5S8Em7HEsGIRyJfjQhSJ08B7ESFw", "1Sub0hVfqELxPDwuDq28CN118NsiAxfOs", "1gqyGieiwl4yVrZd7dANk_Qkq_LX90NJU", "1TKSHOCVvg6CQpTsHqMj5HaOn7ZsZW_w9", "1Yrc9w_iAtmm_Ban-0xuBPLx_hGlc7HUi", "1Q1PcezGG_LFC8GqE2FpHS_hWywylZW1n", "1UbXobiAtGpu4DJOFTfL9Itr8pmwdimCr", "1mqjrja9tI_B2wgN06r0mn_FEzG0Fg0xM", "1wrGv-DbGR-OPJj7AgPWG72OjkZkQA6HL", "1XXRqff-ry7rEdz9eiy6x56UaHQGbHnfx"],recent:true,badge:"New album"},
  {id:"p2",title:"1st Kirsten Hyacint Birthday Coverage",cat:"Birthday",date:"2026-10-12",tags:["Photo","Video"],blurb:"",url:"https://sites.google.com/view/kirsten-first-birthday/kirsten-1st-birthday",photos:["1PEb7K6hCM_2eZ9VmUG31oqui5bZ3KOuN", "1S7rGmJ6cypJ3T9QjnsBZMfWgkWn8HS9r", "19-J_muZPLV8-ybvrFC66V4E7xvb0JSFn", "1lduhUrUPSbwtdnHeST-LaqLVKMVVKnsK", "1mxGkg4SHa7FvDOg7HKzPN1XCG63r9zu6"],recent:true,badge:"New album"},
  {id:"p3",title:"Julienne's Decade & Eight",cat:"Debut",date:"2026-10-03",tags:["Film","Photo","Editorial"],blurb:"",url:"https://sites.google.com/view/lumo-room/julienne-debut",photos:["1GSHsge3cKGumJJZ7hogqmvsMYml_xCOe", "1GSHsge3cKGumJJZ7hogqmvsMYml_xCOe", "1X_RPVrU2c9kRQjqI3b_0dRs_xE07tZpf", "1MuFdqW_fH0UZzuI05wAvx9ipzNqLC4JN", "1T5HRDQFv59m_UmZX5Ss-7oUqTvhmBbLo", "1eNu-aQrGE6Vv5b597luoBnweod6s3ubP", "1E3ZMlkAg9KMPxlset-OkjeQ3Rzt8abfu", "1Mu2cvd5UQCS4BBElcelKdAQpuh3Ift3b", "1O9OZFliNhW9K14pmOT0kZryHD9gvqfDp", "1z1T8Ahnwjcoa_bVFiPVs6Df8MwTCqpXH", "1pkAjxmcf-Q8O6Qk3H6fA_eV6NcAaXfBK", "1cSWHs_tO0CnvBmz7HIk3SgAUSCT1Am49", "1FViA4JfyUOduT_pfoeRyrIUQpbxXiaDl", "1HlgW_XRSdm4Jc1iaKUIpkZljCY-reqlc", "1FtKyeQQwK63XF5bRsPFCj4m9zZH66LpL", "1AzPN5xXpwokPkD_bixDgaOVu6Gf8FXmj", "1ghi2_64Y_Sv9lRzKZokzRTbr_ESsG_GJ"],recent:true,badge:"Highlights"},
  {id:"p4",title:"Product Campaign",cat:"Commercial",date:"2026-09-21",tags:["Photo","Studio","Outdoor"],blurb:"",url:"",photos:["1Sj0nfwgtFvEoRvvmKcRMfdu6b-8p4o4a", "199V29AeDEjppn5uvmJ8ow0LWx_iAeaXQ", "1-T9gis52yPpm5CUlWoGpyoVudM0VwDW3", "1VHKBmeUmH_tI6DL1h8IA18FIPgn1nLch", "1FylGbPXHFcXk8FefbSYR7D-F6Dxbk52D", "1SDc-t7re8HTXO2WdoorHX2RwtokLm7tr", "1_FjBWDQM8DwMpYA6rs3TgJjtw1DgSNgy", "1MUtvYT9oQv4q4e-t_fQsrJFTeBYgKrqO", "13b4jnaX05-Fwav7cGb6YilDeaxxJe2j4", "1MyVieIMQ_muq4liFFD3i6QBN5wFmWN4V", "1oVPQECFtqfsyFEnN_mHuuc1EOcj9tLh0"]},
  {id:"p5",title:"Corporate Profile",cat:"Corporate",date:"2026-09-09",tags:["Film","Interview"],blurb:"",url:"",photos:[]},
  {id:"p6",title:"Wedding Film",cat:"Wedding",date:"2026-08-30",tags:["Film","Photo"],blurb:"",url:"",photos:[]},
  {id:"p8",title:"Kirsten Hyacint Baptism",cat:"Christening",date:"2026-10-14",tags:["Photo","Film"],blurb:"",url:"",photos:[],recent:true,badge:"New album"},
  {id:"p9",title:"Rea's Volume 18",cat:"Debut",date:"2026-9-13",tags:["Photo","Film"],blurb:"",url:"https://sites.google.com/view/rea-debut-lumoroom/main-page",photos:["1u5_SQsIMVCJK4b0rc8uhgMMlc0tYIXHQ", "1LIYwAmIu1M2ckfcUxn6Cn3EnEm8KXKEx", "1xWxZkmk5HKSC8AvQFYsRJ-yJLgRSjkTU", "1g8cSjiitLYp00Ki1n8hZ27dkwVL7-7i5", "1UIxZYV1Am3sq1FzekwIDAYYYh9JCPxqy", "1t-p1HWcBI4hjlOBoDlYI6dVuuTudFd7l", "1CFsT6LNPdoPqyF_3ZB4YjSE3HwSbANtd", "1N2pS47lKz5VMp5tDMuuS3Uf4R6DdGWIM", "1u6DZ_5p-DIdBpqTBnOe690qcc4B6XkZd", "1ssUlRMBC_HNs4UfMnJsKQzpToIpKFELK"]},
  

];
var GALLERY_URL = "";   // fallback link used when a project has no url of its own

/* FILMS that belong to no project (they show on the Featured films strip and page only).
   Example:  {title:"Brand film", label:"Made for Acme", video:"Drive link", thumb:"Drive link of a photo", date:"2026-11-02", url:"https://..."}
   title = the name under the film.   label = the small line under it (where it is from).   thumb = optional picture, else the film's own frame.
   date = optional, newest first.   url = optional link shown in the player. */
var FILMS = [];
