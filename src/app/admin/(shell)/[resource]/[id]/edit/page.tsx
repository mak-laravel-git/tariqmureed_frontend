import { notFound } from "next/navigation";
import { connection } from "next/server";

import { PageHeader } from "@/components/admin/AdminUi";
import { AdvertisementForm, ArticleForm, GenericRecordForm } from "@/components/admin/RecordForms";
import { StaffForm } from "@/components/admin/StaffForm";
import { VideoForm } from "@/components/admin/VideoForm";
import { getAdOptions, getArticleOptions, getCurrentAdmin, getMedia, getRecord, getStaffRoles } from "@/lib/admin/data";
import { isResourceKey, resources } from "@/lib/admin/resources";

/** Private, request-time page: allowed to block during navigation. */
export const instant = false;

export default async function EditRecordPage(props: PageProps<"/admin/[resource]/[id]/edit">) {
  await connection();

  const { resource, id } = await props.params;

  if (!isResourceKey(resource) || resources[resource].readOnly) {
    notFound();
  }

  const record = await getRecord(resource, id);

  if (!record) {
    notFound();
  }

  const config = resources[resource];

  if (config.form === "staff") {
    const [user, roles, media] = await Promise.all([getCurrentAdmin(), getStaffRoles(), getMedia()]);

    return (
      <>
        <PageHeader
          back={{ href: `/admin/${resource}`, label: `Back to ${config.label.toLowerCase()}` }}
          title={`Edit ${record.title}`}
          description="Change the profile, role or password and save."
        />
        <StaffForm
          media={media}
          record={record}
          cancelHref={`/admin/${resource}/${id}`}
          isSelf={String(user?.id) === record.id}
          roles={roles}
        />
      </>
    );
  }

  if (config.form === "video") {
    return (
      <>
        <PageHeader
          back={{ href: `/admin/${resource}`, label: "Back to videos" }}
          title={`Edit ${record.title}`}
          description="Change the video, its details or when it is published, and save."
        />
        <VideoForm record={record} cancelHref={`/admin/${resource}/${id}`} media={await getMedia()} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        back={{ href: `/admin/${resource}`, label: `Back to ${config.label.toLowerCase()}` }}
        title={`Edit ${record.title}`}
        description="Update the fields below and save the record."
      />

      {config.form === "article" ? (
        <ArticleForm resource={resource} record={record} cancelHref={`/admin/${resource}/${id}`} options={await getArticleOptions()} />
      ) : config.form === "advertisement" ? (
        <AdvertisementForm resource={resource} record={record} cancelHref={`/admin/${resource}/${id}`} options={await getAdOptions()} />
      ) : (
        <GenericRecordForm
          resource={resource}
          record={record}
          cancelHref={`/admin/${resource}/${id}`}
          imageLabel={config.imageLabel}
          imageRatio={config.imageRatio}
          footerOption={config.footerOption}
          media={config.imageLabel ? await getMedia() : undefined}
        />
      )}
    </>
  );
}
